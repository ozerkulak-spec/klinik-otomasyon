const mongoose = require('mongoose');

const commissionRuleSchema = new mongoose.Schema({
  // Kuralın hangi seviyede olduğu (öncelik sırası)
  ruleLevel: {
    type: String,
    enum: ['session', 'client', 'psychologist'],
    required: true,
    index: true
  },

  // İlgili kayıt referansları (seviyeye göre)
  appointment: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Appointment',
    index: true
  },

  client: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Client',
    index: true
  },

  psychologist: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    index: true
  },

  // Komisyon tipi
  commissionType: {
    type: String,
    enum: ['percentage', 'fixed_amount', 'special'],
    required: true,
    default: 'percentage'
  },

  // Yüzde bazlı komisyon (percentage tipinde)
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

  // Sabit tutar bazlı komisyon (fixed_amount tipinde)
  clinicFixedAmount: {
    type: Number,
    min: 0
  },

  // Özel durum komisyonu (special tipinde)
  specialType: {
    type: String,
    enum: ['all_clinic', 'all_psychologist', 'custom'],
    default: 'custom'
  },

  // Kural açıklaması
  description: {
    type: String,
    trim: true
  },

  // Aktif/Pasif
  isActive: {
    type: Boolean,
    default: true
  },

  // Geçerlilik tarihleri
  validFrom: {
    type: Date
  },

  validUntil: {
    type: Date
  },

  // Oluşturan kullanıcı
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true
});

// Index'ler
commissionRuleSchema.index({ ruleLevel: 1, appointment: 1 });
commissionRuleSchema.index({ ruleLevel: 1, client: 1 });
commissionRuleSchema.index({ ruleLevel: 1, psychologist: 1 });
commissionRuleSchema.index({ isActive: 1, validFrom: 1, validUntil: 1 });

// Validasyon: Yüzde bazlı komisyonda toplamı kontrol et
commissionRuleSchema.pre('save', function(next) {
  if (this.commissionType === 'percentage') {
    if (!this.clinicPercentage || !this.psychologistPercentage) {
      return next(new Error('Yüzde bazlı komisyonda klinik ve psikolog yüzdesi gereklidir'));
    }
    
    const total = this.clinicPercentage + this.psychologistPercentage;
    if (Math.abs(total - 100) > 0.01) {
      return next(new Error('Komisyon yüzdeleri toplamı 100 olmalıdır'));
    }
  }

  if (this.commissionType === 'fixed_amount' && !this.clinicFixedAmount) {
    return next(new Error('Sabit tutar komisyonunda klinik tutarı gereklidir'));
  }

  if (this.commissionType === 'special' && !this.specialType) {
    return next(new Error('Özel komisyonda özel tip belirtilmelidir'));
  }

  next();
});

module.exports = mongoose.model('CommissionRule', commissionRuleSchema);
