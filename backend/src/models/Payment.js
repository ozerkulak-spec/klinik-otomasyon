const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
  // Danışan
  client: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Client',
    required: true
  },

  // İlişkili randevu (varsa)
  appointment: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Appointment'
  },

  // Ödeme bilgileri
  amount: {
    type: Number,
    required: [true, 'Tutar gereklidir'],
    min: 0
  },
  
  paymentMethod: {
    type: String,
    enum: ['cash', 'credit_card', 'debit_card', 'bank_transfer', 'other'],
    default: 'cash'
  },

  paymentDate: {
    type: Date,
    default: Date.now,
    required: true
  },

  description: {
    type: String,
    trim: true
  },

  // İşlemi yapan
  processedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  // Durum
  status: {
    type: String,
    enum: ['completed', 'pending', 'cancelled'],
    default: 'completed'
  },

  // İptal bilgileri
  cancelledAt: Date,
  cancelledBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  cancellationReason: String

}, {
  timestamps: true
});

// Index'ler
paymentSchema.index({ client: 1, paymentDate: -1 });
paymentSchema.index({ appointment: 1 });
paymentSchema.index({ paymentDate: -1 });
paymentSchema.index({ status: 1 });

module.exports = mongoose.model('Payment', paymentSchema);
