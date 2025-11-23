const User = require('../models/User');
const LoginLog = require('../models/LoginLog');
const PasswordResetToken = require('../models/PasswordResetToken');
const { generateToken } = require('../utils/jwt');
const { logLogin, logAction } = require('../middleware/auditMiddleware');
const crypto = require('crypto');

/**
 * Kullanıcı girişi
 * POST /api/auth/login
 */
exports.login = async (req, res) => {
  try {
    const { emailOrPhone, password } = req.body;
    
    // Email veya telefon kontrolü
    if (!emailOrPhone || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email/Telefon ve şifre gereklidir'
      });
    }
    
    // Kullanıcıyı bul (email veya telefon ile)
    const user = await User.findOne({
      $or: [
        { email: emailOrPhone.toLowerCase() },
        { phone: emailOrPhone }
      ],
      isActive: true
    }).select('+password');
    
    if (!user) {
      // Başarısız giriş logu (kullanıcı bulunamadı)
      await LoginLog.create({
        user: null,
        action: 'failed_login',
        ipAddress: req.ip || req.connection.remoteAddress,
        userAgent: req.headers['user-agent'],
        reason: 'Kullanıcı bulunamadı'
      });
      
      return res.status(401).json({
        success: false,
        message: 'Geçersiz giriş bilgileri'
      });
    }
    
    // Şifreyi kontrol et
    const isPasswordMatch = await user.matchPassword(password);
    
    if (!isPasswordMatch) {
      // Başarısız giriş logu (yanlış şifre)
      await LoginLog.create({
        user: user._id,
        action: 'failed_login',
        ipAddress: req.ip || req.connection.remoteAddress,
        userAgent: req.headers['user-agent'],
        reason: 'Yanlış şifre'
      });
      
      return res.status(401).json({
        success: false,
        message: 'Geçersiz giriş bilgileri'
      });
    }
    
    // JWT token oluştur
    const token = generateToken({
      id: user._id,
      role: user.role
    });
    
    // Başarılı giriş logu
    await LoginLog.create({
      user: user._id,
      action: 'login',
      ipAddress: req.ip || req.connection.remoteAddress,
      userAgent: req.headers['user-agent']
    });
    
    res.status(200).json({
      success: true,
      message: 'Giriş başarılı',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        title: user.title,
        specialization: user.specialization
      }
    });
    
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Giriş işlemi sırasında bir hata oluştu'
    });
  }
};

/**
 * Kullanıcı çıkışı
 * POST /api/auth/logout
 */
exports.logout = async (req, res) => {
  try {
    // Çıkış logu kaydet
    await LoginLog.create({
      user: req.user._id,
      action: 'logout',
      ipAddress: req.ip || req.connection.remoteAddress,
      userAgent: req.headers['user-agent']
    });
    
    res.status(200).json({
      success: true,
      message: 'Çıkış başarılı'
    });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({
      success: false,
      message: 'Çıkış işlemi sırasında bir hata oluştu'
    });
  }
};

/**
 * Mevcut kullanıcı bilgilerini getir
 * GET /api/auth/me
 */
exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    
    res.status(200).json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        title: user.title,
        specialization: user.specialization,
        commissionRate: user.commissionRate
      }
    });
  } catch (error) {
    console.error('GetMe error:', error);
    res.status(500).json({
      success: false,
      message: 'Kullanıcı bilgileri alınamadı'
    });
  }
};

/**
 * Şifre sıfırlama isteği - Enhanced with PasswordResetToken
 * POST /api/auth/forgot-password
 */
exports.forgotPassword = async (req, res) => {
  try {
    const { identifier, type = 'email' } = req.body; // identifier: email or phone
    
    if (!identifier) {
      return res.status(400).json({
        success: false,
        message: 'Email veya telefon gereklidir'
      });
    }
    
    // Kullanıcıyı bul
    const user = await User.findOne({
      $or: [
        { email: identifier.toLowerCase() },
        { phone: identifier }
      ]
    });
    
    if (!user) {
      // Güvenlik: Kullanıcı olmasa bile başarılı mesajı döndür
      return res.status(200).json({
        success: true,
        message: 'Şifre sıfırlama talimatları gönderildi'
      });
    }
    
    // Eski tokenları geçersiz kıl
    await PasswordResetToken.invalidateUserTokens(user._id);
    
    // Yeni token oluştur
    const token = crypto.randomBytes(32).toString('hex');
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
    
    // Token'ı kaydet
    await PasswordResetToken.create({
      user: user._id,
      token: hashedToken,
      type: type,
      sentTo: type === 'email' ? user.email : user.phone,
      expiresAt: Date.now() + 3600000 // 1 saat
    });
    
    // Audit log
    await logAction(req, user, 'PASSWORD_RESET_REQUEST', 'User', user._id, {
      type: type,
      sentTo: type === 'email' ? user.email : user.phone
    });
    
    // ÖNEMLİ: Gerçek projede email/SMS servis entegrasyonu yapılacak
    // Şimdilik dummy servis - console'a yazdır
    if (type === 'email') {
      console.log(`[DUMMY EMAIL SERVICE] Şifre sıfırlama linki gönderildi: ${user.email}`);
      console.log(`Token: ${token}`);
      console.log(`Link: http://localhost:3000/reset-password?token=${token}`);
    } else {
      console.log(`[DUMMY SMS SERVICE] Şifre sıfırlama kodu gönderildi: ${user.phone}`);
      console.log(`Token: ${token}`);
    }
    
    res.status(200).json({
      success: true,
      message: 'Şifre sıfırlama talimatları gönderildi',
      // Geliştirme ortamında token'ı döndür (production'da kaldırılacak)
      ...(process.env.NODE_ENV === 'development' && { token })
    });
    
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({
      success: false,
      message: 'Şifre sıfırlama işlemi başarısız'
    });
  }
};

/**
 * Şifre sıfırlama - Enhanced with PasswordResetToken
 * POST /api/auth/reset-password
 */
exports.resetPassword = async (req, res) => {
  try {
    const { token, newPassword } = req.body;
    
    if (!token || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Token ve yeni şifre gereklidir'
      });
    }
    
    // Şifre uzunluk kontrolü
    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Şifre en az 6 karakter olmalıdır'
      });
    }
    
    // Token'ı hash'le ve bul
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
    const resetToken = await PasswordResetToken.findValidToken(hashedToken);
    
    if (!resetToken) {
      return res.status(400).json({
        success: false,
        message: 'Geçersiz veya süresi dolmuş token'
      });
    }
    
    // Kullanıcıyı bul
    const user = await User.findById(resetToken.user).select('+password');
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Kullanıcı bulunamadı'
      });
    }
    
    // Yeni şifreyi kaydet
    user.password = newPassword;
    await user.save();
    
    // Token'ı kullanıldı olarak işaretle
    const ipAddress = req.ip || req.connection.remoteAddress;
    await resetToken.markAsUsed(ipAddress);
    
    // Audit log
    await logAction(req, user, 'PASSWORD_RESET_COMPLETE', 'User', user._id, {
      resetMethod: resetToken.type,
      ipAddress: ipAddress
    });
    
    res.status(200).json({
      success: true,
      message: 'Şifre başarıyla değiştirildi'
    });
    
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({
      success: false,
      message: 'Şifre sıfırlama işlemi başarısız'
    });
  }
};

/**
 * Şifre değiştirme (Oturumlu kullanıcı)
 * POST /api/auth/change-password
 */
exports.changePassword = async (req, res) => {
  try {
    const { oldPassword, newPassword } = req.body;
    
    if (!oldPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Eski ve yeni şifre gereklidir'
      });
    }
    
    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Yeni şifre en az 6 karakter olmalıdır'
      });
    }
    
    // Kullanıcıyı bul
    const user = await User.findById(req.user._id).select('+password');
    
    // Eski şifreyi kontrol et
    const isMatch = await user.matchPassword(oldPassword);
    
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Mevcut şifre yanlış'
      });
    }
    
    // Yeni şifreyi kaydet
    user.password = newPassword;
    await user.save();
    
    // Audit log
    await logAction(req, user, 'PASSWORD_CHANGE', 'User', user._id, {
      changedBy: 'self'
    });
    
    res.status(200).json({
      success: true,
      message: 'Şifre başarıyla değiştirildi'
    });
    
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({
      success: false,
      message: 'Şifre değiştirme işlemi başarısız'
    });
  }
};
