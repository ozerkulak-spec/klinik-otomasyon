const mongoose = require('mongoose');

const loginLogSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: false // Kullan�c� bulunamad���nda null olabilir
  },
  action: {
    type: String,
    enum: ['login', 'logout', 'failed_login'],
    required: false // Kullan�c� bulunamad���nda null olabilir
  },
  ipAddress: {
    type: String,
    required: false // Kullan�c� bulunamad���nda null olabilir
  },
  userAgent: {
    type: String,
    default: ''
  },
  timestamp: {
    type: Date,
    default: Date.now
  },
  // Başarısız giriş için ek bilgi
  reason: {
    type: String,
    default: ''
  }
});

// Index'ler - hızlı sorgulama için
loginLogSchema.index({ user: 1, timestamp: -1 });
loginLogSchema.index({ timestamp: -1 });

module.exports = mongoose.model('LoginLog', loginLogSchema);

