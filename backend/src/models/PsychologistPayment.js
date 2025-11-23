const mongoose = require('mongoose');

const psychologistPaymentSchema = new mongoose.Schema({
  // Ödeme yapılan psikolog
  psychologist: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },

  // Ödeme tutarı
  amount: {
    type: Number,
    required: true,
    min: 0
  },

  // Ödeme tarihi
  paymentDate: {
    type: Date,
    required: true,
    default: Date.now,
    index: true
  },

  // Ödeme yöntemi
  paymentMethod: {
    type: String,
    enum: ['cash', 'bank_transfer', 'check', 'other'],
    required: true
  },

  // Ödemeyi yapan (yönetici)
  paidBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  // Etkilenen seanslar (SessionFinance referansları)
  affectedSessions: [{
    sessionFinance: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SessionFinance',
      required: true
    },
    allocatedAmount: {
      type: Number,
      required: true,
      min: 0
    },
    sessionDate: {
      type: Date,
      required: true
    }
  }],

  // Toplam etkilenen seans sayısı
  totalSessions: {
    type: Number,
    default: 0
  },

  // Ödeme dönemi (opsiyonel)
  paymentPeriod: {
    startDate: Date,
    endDate: Date
  },

  // Açıklama
  description: {
    type: String,
    trim: true
  },

  // Notlar
  notes: {
    type: String,
    trim: true
  },

  // Ödeme durumu
  status: {
    type: String,
    enum: ['completed', 'cancelled', 'reversed'],
    default: 'completed',
    index: true
  },

  // İptal/Geri alma bilgisi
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
psychologistPaymentSchema.index({ psychologist: 1, paymentDate: -1 });
psychologistPaymentSchema.index({ status: 1, paymentDate: -1 });
psychologistPaymentSchema.index({ paidBy: 1, createdAt: -1 });

// Pre-save: Etkilenen seans sayısını güncelle
psychologistPaymentSchema.pre('save', function(next) {
  this.totalSessions = this.affectedSessions.length;
  next();
});

// Method: Ödemeyi iptal et
psychologistPaymentSchema.methods.cancelPayment = function(userId, reason) {
  if (this.status !== 'completed') {
    throw new Error('Sadece tamamlanmış ödemeler iptal edilebilir');
  }

  this.status = 'cancelled';
  this.cancelledAt = new Date();
  this.cancelledBy = userId;
  this.cancellationReason = reason;

  return this;
};

// Static method: Psikolog için toplam ödeme hesapla
psychologistPaymentSchema.statics.getTotalPaidToPsychologist = async function(psychologistId, startDate, endDate) {
  const query = {
    psychologist: psychologistId,
    status: 'completed'
  };

  if (startDate || endDate) {
    query.paymentDate = {};
    if (startDate) query.paymentDate.$gte = startDate;
    if (endDate) query.paymentDate.$lte = endDate;
  }

  const result = await this.aggregate([
    { $match: query },
    {
      $group: {
        _id: null,
        totalAmount: { $sum: '$amount' },
        totalPayments: { $sum: 1 },
        totalSessions: { $sum: '$totalSessions' }
      }
    }
  ]);

  return result.length > 0 ? result[0] : { totalAmount: 0, totalPayments: 0, totalSessions: 0 };
};

module.exports = mongoose.model('PsychologistPayment', psychologistPaymentSchema);
