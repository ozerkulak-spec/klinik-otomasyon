const jwt = require('jsonwebtoken');

/**
 * JWT Token oluştur
 * @param {Object} payload - Token içine konulacak veri (user id, role vb.)
 * @returns {String} JWT token
 */
const generateToken = (payload) => {
  return jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '7d'
  });
};

/**
 * JWT Token doğrula
 * @param {String} token - Doğrulanacak token
 * @returns {Object} Decode edilmiş token verisi
 */
const verifyToken = (token) => {
  try {
    return jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    throw new Error('Geçersiz veya süresi dolmuş token');
  }
};

module.exports = {
  generateToken,
  verifyToken
};
