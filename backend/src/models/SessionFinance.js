const mongoose = require('mongoose');

const paymentRecordSchema = new mongoose.Schema({
  amount: {
    type: Number,
    required: true,
    min: 0
  },
  paymentDate: {
    type: Date,
    required: true,
    default: Date.now
  },
  paymentMethod: {
    type: String,
    enum: ['cash', 'credit_card', 'bank_transfer', 'check', 'other'],
    required: true
  },
  receivedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  notes: {
    type: String,
    trim: true
  }
}, { _id: true });

const sessionFinanceSchema = new mongoose.Schema({
  // İlişkili seans
  appointment: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Appointment',
    required: true,
    unique: true,
    index: true
  },

  // İlişkili psikolog ve danışan
  psychologist: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },

  client: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Client',
    required: true,
    index: true
  },

  // Seans ücreti
  sessionPrice: {
    type: Number,
    required: true,
    min: 0
  },

  // Komisyon detayları
  commissionType: {
    type: String,
    enum: ['percentage', 'fixed_amount', 'special'],
    required: true,
    default: 'percentage'
  },

  // Hesaplanmış paylar
  clinicShare: {
    type: Number,
    required: true,
    min: 0
  },

  psychologistShare: {
    type: Number,
    required: true,
    min: 0
  },

  // Yüzde bilgileri (log için)
  clinicPercentage: {
    type: Number,
    min: 0,
    max: 100
  },

  psychologistPercentage: {
    type: Number,
    min: 0,
    max: 100
  },

  // Kullanılan komisyon kuralı
  appliedCommissionRule: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'CommissionRule'
  },

  commissionRuleLevel: {
    type: String,
    enum: ['session', 'client', 'psychologist', 'default']
  },

  // Ödeme kayıtları (danışandan gelen ödemeler)
  paymentRecords: [paymentRecordSchema],

  // Toplam alınan ödeme
  totalPaid: {
    type: Number,
    default: 0,
    min: 0
  },

  // Kalan danışan borcu
  remainingClientDebt: {
    type: Number,
    default: 0,
    min: 0
  },

  // Psikoloğun hak ettiği tutar (birikmiş)
  psychologistAccrued: {
    type: Number,
    default: 0,
    min: 0
  },

  // Psikoloğun bekleyen tutarı (ödenmemiş)
  psychologistPending: {
    type: Number,
    default: 0,
    min: 0
  },

  // Psikoloğa ödenen tutar
  psychologistPaid: {
    type: Number,
    default: 0,
    min: 0
  },

  // Psikoloğa yapılan ödemeler (referanslar)
  psychologistPayments: [{
    payment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PsychologistPayment'
    },
    amount: {
      type: Number,
      required: true
    },
    paidAt: {
      type: Date,
      required: true
    }
  }],

  // Seans tarihi (hızlı erişim için)
  sessionDate: {
    type: Date,
    required: true,
    index: true
  },

  // Finansal durum
  financialStatus: {
    type: String,
    enum: ['unpaid', 'partially_paid', 'fully_paid', 'psychologist_paid', 'completed'],
    default: 'unpaid',
    index: true
  },

  // Notlar
  notes: {
    type: String,
    trim: true
  }
}, {
  timestamps: true
});

// Index'ler
sessionFinanceSchema.index({ psychologist: 1, sessionDate: -1 });
sessionFinanceSchema.index({ client: 1, sessionDate: -1 });
sessionFinanceSchema.index({ financialStatus: 1, psychologist: 1 });
sessionFinanceSchema.index({ psychologistPending: -1, sessionDate: 1 });

// Virtual: Ödeme tamamlama yüzdesi
sessionFinanceSchema.virtual('paymentCompletionRate').get(function() {
  if (this.sessionPrice === 0) return 100;
  return (this.totalPaid / this.sessionPrice) * 100;
});

// Virtual: Psikolog ödeme tamamlama yüzdesi
sessionFinanceSchema.virtual('psychologistPaymentRate').get(function() {
  if (this.psychologistShare === 0) return 100;
  return (this.psychologistPaid / this.psychologistShare) * 100;
});

// Method: Danışandan ödeme al
sessionFinanceSchema.methods.receivePayment = function(amount, paymentMethod, receivedBy, notes) {
  if (amount <= 0) {
    throw new Error('Ödeme tutarı 0\'dan büyük olmalıdır');
  }

  if (amount > this.remainingClientDebt) {
    throw new Error('Ödeme tutarı kalan borçtan fazla olamaz');
  }

  // Ödeme kaydı ekle
  this.paymentRecords.push({
    amount,
    paymentMethod,
    receivedBy,
    notes,
    paymentDate: new Date()
  });

  // Toplam ödemeyi güncelle
  this.totalPaid += amount;

  // Kalan borcu düş
  this.remainingClientDebt -= amount;

  // Komisyon oranına göre psikoloğun hak edişini artır
  const psychologistRatio = this.psychologistShare / this.sessionPrice;
  const psychologistAccrual = amount * psychologistRatio;
  
  this.psychologistAccrued += psychologistAccrual;
  this.psychologistPending += psychologistAccrual;

  // Finansal durumu güncelle
  this.updateFinancialStatus();

  return this;
};

// Method: Psikoloğa ödeme yap
sessionFinanceSchema.methods.payToPsychologist = function(amount, paymentRef, paidAt) {
  if (amount <= 0) {
    throw new Error('Ödeme tutarı 0\'dan büyük olmalıdır');
  }

  if (amount > this.psychologistPending) {
    throw new Error('Ödeme tutarı bekleyen tutardan fazla olamaz');
  }

  // Ödeme kaydı ekle
  this.psychologistPayments.push({
    payment: paymentRef,
    amount,
    paidAt
  });

  // Bekleyen tutarı düş
  this.psychologistPending -= amount;

  // Ödenen tutarı artır
  this.psychologistPaid += amount;

  // Finansal durumu güncelle
  this.updateFinancialStatus();

  return this;
};

// Method: Finansal durumu güncelle
sessionFinanceSchema.methods.updateFinancialStatus = function() {
  if (this.remainingClientDebt === 0 && this.psychologistPending === 0) {
    this.financialStatus = 'completed';
  } else if (this.psychologistPending === 0 && this.remainingClientDebt > 0) {
    this.financialStatus = 'psychologist_paid';
  } else if (this.remainingClientDebt === 0) {
    this.financialStatus = 'fully_paid';
  } else if (this.totalPaid > 0) {
    this.financialStatus = 'partially_paid';
  } else {
    this.financialStatus = 'unpaid';
  }
};

// Pre-save: İlk oluşturmada kalan borcu ayarla
sessionFinanceSchema.pre('save', function(next) {
  if (this.isNew) {
    this.remainingClientDebt = this.sessionPrice;
  }
  next();
});

module.exports = mongoose.model('SessionFinance', sessionFinanceSchema);
