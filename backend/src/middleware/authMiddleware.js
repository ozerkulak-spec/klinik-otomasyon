const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { logUnauthorizedAccess } = require('./auditMiddleware');

/**
 * Enhanced Authentication Middleware
 * 
 * JWT token doğrulama ve kullanıcı yetkilendirme
 * Email veya telefon ile giriş desteği
 * Refresh token desteği
 */

const JWT_SECRET = process.env.JWT_SECRET || 'klinik-secret-key-2024';
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'klinik-refresh-secret-2024';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '24h';
const JWT_REFRESH_EXPIRES_IN = process.env.JWT_REFRESH_EXPIRES_IN || '7d';

/**
 * Access token doğrulama
 */
const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
      await logUnauthorizedAccess(req);
      return res.status(401).json({
        success: false,
        message: 'Token bulunamadı'
      });
    }

    // Token'ı doğrula
    jwt.verify(token, JWT_SECRET, async (err, decoded) => {
      if (err) {
        await logUnauthorizedAccess(req);
        return res.status(403).json({
          success: false,
          message: 'Token geçersiz veya süresi dolmuş'
        });
      }

      // Kullanıcıyı veritabanından al (güncel bilgiler için)
      const user = await User.findById(decoded.userId).select('-password');
      
      if (!user) {
        await logUnauthorizedAccess(req);
        return res.status(404).json({
          success: false,
          message: 'Kullanıcı bulunamadı'
        });
      }

      // Kullanıcı aktif mi kontrol et
      if (!user.isActive) {
        return res.status(403).json({
          success: false,
          message: 'Kullanıcı hesabı devre dışı'
        });
      }

      // Request objesine kullanıcı bilgilerini ekle
      req.user = {
        userId: user._id,
        email: user.email,
        phone: user.phone,
        role: user.role,
        firstName: user.firstName,
        lastName: user.lastName
      };

      next();
    });
  } catch (error) {
    console.error('Auth middleware error:', error);
    return res.status(500).json({
      success: false,
      message: 'Kimlik doğrulama hatası'
    });
  }
};

/**
 * Optional authentication (token varsa doğrula, yoksa devam et)
 */
const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      req.user = null;
      return next();
    }

    jwt.verify(token, JWT_SECRET, async (err, decoded) => {
      if (err) {
        req.user = null;
        return next();
      }

      const user = await User.findById(decoded.userId).select('-password');
      
      if (user && user.isActive) {
        req.user = {
          userId: user._id,
          email: user.email,
          phone: user.phone,
          role: user.role,
          firstName: user.firstName,
          lastName: user.lastName
        };
      } else {
        req.user = null;
      }

      next();
    });
  } catch (error) {
    req.user = null;
    next();
  }
};

/**
 * Access token oluştur
 */
const generateAccessToken = (user) => {
  return jwt.sign(
    {
      userId: user._id,
      email: user.email,
      phone: user.phone,
      role: user.role
    },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
};

/**
 * Refresh token oluştur
 */
const generateRefreshToken = (user) => {
  return jwt.sign(
    {
      userId: user._id,
      type: 'refresh'
    },
    JWT_REFRESH_SECRET,
    { expiresIn: JWT_REFRESH_EXPIRES_IN }
  );
};

/**
 * Refresh token doğrulama
 */
const verifyRefreshToken = (token) => {
  return new Promise((resolve, reject) => {
    jwt.verify(token, JWT_REFRESH_SECRET, (err, decoded) => {
      if (err) {
        reject(err);
      } else {
        resolve(decoded);
      }
    });
  });
};

/**
 * Token'ları yenile
 */
const refreshTokens = async (req, res) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(401).json({
        success: false,
        message: 'Refresh token bulunamadı'
      });
    }

    // Refresh token'ı doğrula
    const decoded = await verifyRefreshToken(refreshToken);

    // Kullanıcıyı al
    const user = await User.findById(decoded.userId).select('-password');

    if (!user || !user.isActive) {
      return res.status(404).json({
        success: false,
        message: 'Kullanıcı bulunamadı veya aktif değil'
      });
    }

    // Yeni token'lar oluştur
    const newAccessToken = generateAccessToken(user);
    const newRefreshToken = generateRefreshToken(user);

    res.json({
      success: true,
      message: 'Token yenilendi',
      data: {
        accessToken: newAccessToken,
        refreshToken: newRefreshToken,
        user: {
          id: user._id,
          email: user.email,
          phone: user.phone,
          firstName: user.firstName,
          lastName: user.lastName,
          role: user.role
        }
      }
    });
  } catch (error) {
    console.error('Refresh token error:', error);
    return res.status(403).json({
      success: false,
      message: 'Refresh token geçersiz veya süresi dolmuş'
    });
  }
};

/**
 * Çoklu token doğrulama (email/phone ile giriş için)
 */
const authenticateWithEmailOrPhone = async (identifier, password) => {
  try {
    // Email veya telefon ile kullanıcıyı bul
    const user = await User.findOne({
      $or: [
        { email: identifier },
        { phone: identifier }
      ]
    });

    if (!user) {
      return { success: false, message: 'Kullanıcı bulunamadı' };
    }

    if (!user.isActive) {
      return { success: false, message: 'Kullanıcı hesabı devre dışı' };
    }

    // Şifreyi kontrol et
    const bcrypt = require('bcryptjs');
    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      return { success: false, message: 'Şifre hatalı' };
    }

    // Token'ları oluştur
    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);

    return {
      success: true,
      user,
      accessToken,
      refreshToken
    };
  } catch (error) {
    console.error('Authentication error:', error);
    return { success: false, message: 'Kimlik doğrulama hatası' };
  }
};

module.exports = {
  authenticateToken,
  optionalAuth,
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
  refreshTokens,
  authenticateWithEmailOrPhone,
  JWT_SECRET,
  JWT_REFRESH_SECRET
};
