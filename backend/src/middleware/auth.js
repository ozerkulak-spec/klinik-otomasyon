const { verifyToken } = require('../utils/jwt');
const User = require('../models/User');

/**
 * JWT token ile kullanıcı doğrulama middleware'i
 */
const protect = async (req, res, next) => {
  let token;
  
  // Header'dan token'ı al
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }
  
  // Token yoksa hata döndür
  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Bu işlem için giriş yapmanız gerekiyor'
    });
  }
  
  try {
    // Token'ı doğrula
    const decoded = verifyToken(token);
    
    // Kullanıcıyı veritabanından getir
    req.user = await User.findById(decoded.id).select('-password');
    
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Kullanıcı bulunamadı'
      });
    }
    
    // Kullanıcı aktif değilse
    if (!req.user.isActive) {
      return res.status(401).json({
        success: false,
        message: 'Hesabınız pasif durumda'
      });
    }
    
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Token geçersiz veya süresi dolmuş'
    });
  }
};

/**
 * Rol bazlı yetkilendirme middleware'i
 * @param  {...string} roles - İzin verilen roller (örn: 'yonetici', 'sekreter')
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Bu işlem için yetkiniz bulunmuyor'
      });
    }
    next();
  };
};

module.exports = { protect, authorize };
