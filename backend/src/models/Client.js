const mongoose = require('mongoose');
const { encryptField } = require('../utils/encryption');

const clientSchema = new mongoose.Schema({
  // Kişisel Bilgiler
  firstName: {
    type: String,
    required: [true, 'Ad gereklidir'],
    trim: true
  },
  lastName: {
    type: String,
    required: [true, 'Soyad gereklidir'],
    trim: true
  },
  email: {
    type: String,
    lowercase: true,
    trim: true,
    match: [/^\S+@\S+\.\S+$/, 'Geçerli bir email adresi giriniz']
  },
  phone: {
    type: String,
    required: [true, 'Telefon gereklidir'],
    trim: true
  },
  identityNumber: {
    type: String,
    trim: true,
    select: false // KVKK - özel veri, şifrelenmiş
  },
  dateOfBirth: {
    type: Date
  },
  gender: {
    type: String,
    enum: ['male', 'female', 'other', 'prefer_not_to_say']
  },

  // İletişim Bilgileri
  address: {
    type: String,
    trim: true
    // KVKK - şifrelenmiş adres
  },
  emergencyContact: {
    name: String,
    phone: String, // KVKK - şifrelenmiş telefon
    relationship: String
  },

  // Tıbbi Bilgiler
  medicalHistory: {
    type: String,
    select: false // KVKK - özel veri, şifrelenmiş
  },
  medications: {
    type: String,
    select: false
  },
  allergies: {
    type: String,
    select: false
  },

  // KVKK ve Onaylar
  kvkkConsent: {
    given: {
      type: Boolean,
      default: false,
      required: true
    },
    date: Date,
    ipAddress: String
  },
  marketingConsent: {
    given: {
      type: Boolean,
      default: false
    },
    date: Date
  },

  // Randevu Geçmişi
  totalSessions: {
    type: Number,
    default: 0
  },
  lastAppointmentDate: Date,
  preferredPsychologist: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },

  // Mali Bilgiler
  totalPaid: {
    type: Number,
    default: 0
  },
  balance: {
    type: Number,
    default: 0
  },
  totalDebt: {
    type: Number,
    default: 0
  },

  // Danışan Tipi
  clientType: {
    type: String,
    enum: ['referred', 'own', 'corporate', 'other'],
    default: 'own'
  },

  // Ücret ve Komisyon Ayarları (Yönetici)
  pricing: {
    customSessionPrice: {
      type: Number,
      min: 0
    },
    commissionType: {
      type: String,
      enum: ['percentage', 'fixed_amount'],
      default: 'percentage'
    },
    // Yüzde bazlı
    clinicPercentage: {
      type: Number,
      min: 0,
      max: 100,
      default: 40
    },
    psychologistPercentage: {
      type: Number,
      min: 0,
      max: 100,
      default: 60
    },
    // Sabit tutar bazlı
    clinicFixedAmount: {
      type: Number,
      min: 0,
      default: 0
    }
  },

  // Notlar (eski alan - geriye dönük uyumluluk)
  notes: {
    type: String,
    select: false
  },

  // Durum
  isActive: {
    type: Boolean,
    default: true
  },
  deactivatedAt: Date,
  deactivatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'archived'],
    default: 'active'
  },

  // İlişkiler
  assignedPsychologist: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },

  // Kayıt Bilgileri
  registeredBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  registrationDate: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Index'ler
clientSchema.index({ phone: 1 });
clientSchema.index({ email: 1 });
clientSchema.index({ firstName: 1, lastName: 1 });
clientSchema.index({ isActive: 1, status: 1 });
clientSchema.index({ lastAppointmentDate: -1 });

// Virtual field - tam ad
clientSchema.virtual('fullName').get(function() {
  return `${this.firstName} ${this.lastName}`;
});

// ToJSON ayarları - virtual field'ları dahil et
clientSchema.set('toJSON', { virtuals: true });
clientSchema.set('toObject', { virtuals: true });

// KVKK - Hassas verileri şifrele (AES-256-GCM)
encryptField(clientSchema, 'identityNumber');
encryptField(clientSchema, 'phone');
encryptField(clientSchema, 'address');
encryptField(clientSchema, 'emergencyContact.phone');
encryptField(clientSchema, 'medicalHistory');

module.exports = mongoose.model('Client', clientSchema);
