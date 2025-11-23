const mongoose = require('mongoose');

/**
 * Password Reset Token Model
 * 
 * Şifre sıfırlama için tek kullanımlık token'lar
 * Email veya SMS ile gönderilir
 * Güvenlik için kısa ömürlü (1 saat)
 */

const passwordResetTokenSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },

  // Reset token (hash'lenmiş)
  token: {
    type: String,
    required: true,
    unique: true,
    index: true
  },

  // Token tipi (email veya sms)
  type: {
    type: String,
    enum: ['email', 'sms'],
    required: true
  },

  // Gönderildiği adres
  sentTo: {
    type: String, // email veya phone
    required: true
  },

  // Kullanıldı mı?
  used: {
    type: Boolean,
    default: false
  },

  // Kullanım zamanı
  usedAt: {
    type: Date
  },

  // Kullanılan IP
  usedFromIp: {
    type: String
  },

  // Oluşturulma zamanı
  createdAt: {
    type: Date,
    default: Date.now,
    index: true
  },

  // Son geçerlilik zamanı (1 saat)
  expiresAt: {
    type: Date,
    required: true,
    default: function() {
      return new Date(Date.now() + 60 * 60 * 1000); // 1 saat
    },
    index: true
  }
});

/**
 * Token geçerli mi kontrol et
 */
passwordResetTokenSchema.methods.isValid = function() {
  return !this.used && this.expiresAt > new Date();
};

/**
 * Token'ı kullan
 */
passwordResetTokenSchema.methods.markAsUsed = async function(ipAddress) {
  this.used = true;
  this.usedAt = new Date();
  this.usedFromIp = ipAddress;
  await this.save();
};

/**
 * Static method: Kullanıcının aktif token'ını bul
 */
passwordResetTokenSchema.statics.findValidToken = async function(token) {
  return this.findOne({
    token,
    used: false,
    expiresAt: { $gt: new Date() }
  }).populate('user', 'email phone firstName lastName');
};

/**
 * Static method: Kullanıcının eski token'larını iptal et
 */
passwordResetTokenSchema.statics.invalidateUserTokens = async function(userId) {
  await this.updateMany(
    { user: userId, used: false },
    { used: true, usedAt: new Date() }
  );
};

/**
 * TTL index: Süresi geçmiş token'ları otomatik sil (24 saat sonra)
 */
passwordResetTokenSchema.index({ createdAt: 1 }, { expireAfterSeconds: 86400 });

const PasswordResetToken = mongoose.model('PasswordResetToken', passwordResetTokenSchema);

module.exports = PasswordResetToken;
