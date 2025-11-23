const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  // Temel Bilgiler
  name: {
    type: String,
    required: [true, 'sim gereklidir'],
    trim: true
  },
  email: {
    type: String,
    required: [true, 'Email gereklidir'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\S+@\S+\.\S+$/, 'Geçerli bir email adresi giriniz']
  },
  phone: {
    type: String,
    required: [true, 'Telefon gereklidir'],
    unique: true,
    trim: true
  },
  password: {
    type: String,
    required: [true, 'Şifre gereklidir'],
    select: false
  },

  // Rol Sistemi
  role: {
    type: String,
    enum: ['yonetici', 'sekreter', 'psikolog'],
    default: 'sekreter',
    required: true
  },

  // Psikolog için özel alanlar
  title: {
    type: String,
    default: ''
  },
  specialization: {
    type: String,
    default: ''
  },
  commissionRate: {
    type: Number,
    default: 0,
    min: 0,
    max: 100
  },
  address: {
    type: String,
    trim: true
  },
  licenseNumber: {
    type: String,
    trim: true
  },
  startDate: {
    type: Date
  },
  defaultSessionPrice: {
    type: Number,
    default: 1000
  },
  biography: {
    type: String,
    trim: true
  },

  // Şifre sıfırlama
  resetPasswordToken: String,
  resetPasswordExpire: Date,

  // Durum
  isActive: {
    type: Boolean,
    default: true
  },
  
  // Tarihler
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Şifre kaydetmeden önce hash''le
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) {
    next();
  }

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Şifre karşılaştırma metodu
userSchema.methods.matchPassword = async function(enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

// Şifre sıfırlama token''ı oluştur
userSchema.methods.getResetPasswordToken = function() {
  const resetToken = Math.random().toString(36).substr(2, 9).toUpperCase();
  this.resetPasswordToken = resetToken;
  this.resetPasswordExpire = Date.now() + 30 * 60 * 1000;
  return resetToken;
};

module.exports = mongoose.model('User', userSchema);
