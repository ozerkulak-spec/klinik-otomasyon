const mongoose = require('mongoose');

const psychologistEarningSchema = new mongoose.Schema({
  // Psikolog
  psychologist: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  // İlişkili randevu
  appointment: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Appointment',
    required: true
  },

  // Gelir bilgileri
  sessionPrice: {
    type: Number,
    required: true,
    min: 0
  },

  // Komisyon oranları (o seanstaki)
  clinicPercentage: {
    type: Number,
    required: true
  },
  psychologistPercentage: {
    type: Number,
    required: true
  },

  // Hesaplanmış tutarlar
  clinicShare: {
    type: Number,
    required: true
  },
  psychologistShare: {
    type: Number,
    required: true
  },

  // Ödeme durumu
  status: {
    type: String,
    enum: ['pending', 'paid', 'cancelled'],
    default: 'pending'
  },

  // Ödeme bilgileri
  paidAt: Date,
  paidBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  paymentMethod: {
    type: String,
    enum: ['cash', 'bank_transfer', 'other']
  },
  paymentNote: String,

  // Danışan bilgisi
  client: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Client'
  },
  clientType: {
    type: String,
    enum: ['referred', 'own', 'corporate', 'other']
  },

  // Tarih
  sessionDate: {
    type: Date,
    required: true
  }

}, {
  timestamps: true
});

// Index'ler
psychologistEarningSchema.index({ psychologist: 1, sessionDate: -1 });
psychologistEarningSchema.index({ status: 1 });
psychologistEarningSchema.index({ appointment: 1 });

module.exports = mongoose.model('PsychologistEarning', psychologistEarningSchema);
