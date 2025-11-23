const mongoose = require('mongoose');

const expenseSchema = new mongoose.Schema({
  // Gider tipi
  type: {
    type: String,
    enum: ['general', 'secret'],
    required: true,
    default: 'general',
    index: true
  },

  // Kategori
  category: {
    type: String,
    enum: [
      'salary',        // Maaş
      'rent',          // Kira
      'utilities',     // Fatura (elektrik, su, internet)
      'supplies',      // Malzeme/sarf
      'maintenance',   // Bakım/onarım
      'marketing',     // Pazarlama
      'tax',           // Vergi
      'insurance',     // Sigorta
      'consulting',    // Danışmanlık
      'other'          // Diğer
    ],
    required: true,
    index: true
  },

  // Tutar
  amount: {
    type: Number,
    required: true,
    min: 0
  },

  // Açıklama
  description: {
    type: String,
    required: true,
    trim: true
  },

  // Gider tarihi
  expenseDate: {
    type: Date,
    required: true,
    default: Date.now,
    index: true
  },

  // Ödeme yöntemi
  paymentMethod: {
    type: String,
    enum: ['cash', 'bank_transfer', 'credit_card', 'check', 'other'],
    default: 'cash'
  },

  // Kaydeden kullanıcı
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },

  // Onaylayan (sadece secret giderler için)
  approvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },

  // Onay durumu (sadece secret giderler için)
  isApproved: {
    type: Boolean,
    default: false
  },

  approvalDate: Date,

  // Notlar
  notes: {
    type: String,
    trim: true
  },

  // Fatura/makbuz bilgisi
  receiptNumber: {
    type: String,
    trim: true
  },

  // Silme işlemi (soft delete)
  isDeleted: {
    type: Boolean,
    default: false
  },

  deletedAt: Date,
  deletedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true
});

// Index'ler
expenseSchema.index({ type: 1, expenseDate: -1 });
expenseSchema.index({ category: 1, expenseDate: -1 });
expenseSchema.index({ createdBy: 1, expenseDate: -1 });
expenseSchema.index({ isDeleted: 1, expenseDate: -1 });

// Secret giderler için approval kontrolü
expenseSchema.pre('save', function(next) {
  if (this.type === 'secret' && this.isNew) {
    // Secret giderler varsayılan olarak onaylanmamış
    this.isApproved = false;
  }
  next();
});

// Soft delete method
expenseSchema.methods.softDelete = function(userId) {
  this.isDeleted = true;
  this.deletedAt = new Date();
  this.deletedBy = userId;
  return this.save();
};

// Static method: Belirli tarih aralığında toplam gider
expenseSchema.statics.getTotalExpenses = async function(startDate, endDate, type = null, includeSecret = true) {
  const query = {
    isDeleted: false,
    expenseDate: {}
  };

  if (startDate) query.expenseDate.$gte = startDate;
  if (endDate) query.expenseDate.$lte = endDate;
  
  // Type filtrelemesi
  if (type) {
    query.type = type;
  } else if (!includeSecret) {
    query.type = 'general'; // Secret giderleri hariç tut
  }

  const result = await this.aggregate([
    { $match: query },
    {
      $group: {
        _id: null,
        totalAmount: { $sum: '$amount' },
        count: { $sum: 1 }
      }
    }
  ]);

  return result.length > 0 ? result[0] : { totalAmount: 0, count: 0 };
};

// Static method: Kategoriye göre gider dağılımı
expenseSchema.statics.getExpensesByCategory = async function(startDate, endDate, includeSecret = true) {
  const query = {
    isDeleted: false,
    expenseDate: {}
  };

  if (startDate) query.expenseDate.$gte = startDate;
  if (endDate) query.expenseDate.$lte = endDate;
  if (!includeSecret) query.type = 'general';

  return await this.aggregate([
    { $match: query },
    {
      $group: {
        _id: '$category',
        totalAmount: { $sum: '$amount' },
        count: { $sum: 1 }
      }
    },
    { $sort: { totalAmount: -1 } }
  ]);
};

module.exports = mongoose.model('Expense', expenseSchema);
