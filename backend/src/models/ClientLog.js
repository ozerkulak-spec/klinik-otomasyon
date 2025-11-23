const mongoose = require('mongoose');

const clientLogSchema = new mongoose.Schema({
  // Danışan
  client: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Client',
    required: true
  },

  // İşlem yapan
  performedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  // İşlem tipi
  action: {
    type: String,
    enum: [
      'client_created',
      'client_updated',
      'client_deleted',
      'appointment_created',
      'appointment_updated',
      'appointment_cancelled',
      'payment_added',
      'payment_cancelled',
      'note_added',
      'note_updated',
      'note_deleted',
      'pricing_updated',
      'commission_updated'
    ],
    required: true
  },

  // İşlem detayları
  details: {
    type: mongoose.Schema.Types.Mixed // JSON olarak detaylar
  },

  // IP ve kullanıcı bilgisi
  ipAddress: String,
  userAgent: String,

  // Tarih
  timestamp: {
    type: Date,
    default: Date.now
  }

}, {
  timestamps: false // timestamp alanı zaten var
});

// Index'ler
clientLogSchema.index({ client: 1, timestamp: -1 });
clientLogSchema.index({ performedBy: 1, timestamp: -1 });
clientLogSchema.index({ action: 1 });
clientLogSchema.index({ timestamp: -1 });

module.exports = mongoose.model('ClientLog', clientLogSchema);
