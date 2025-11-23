const mongoose = require('mongoose');

const roomSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Oda adı gereklidir'],
    trim: true
  },
  color: {
    type: String,
    required: [true, 'Oda rengi gereklidir'],
    enum: ['Beyaz', 'Yeşil', 'Mavi', 'Turuncu'],
    unique: true
  },
  colorCode: {
    type: String,
    required: true
    // Beyaz: #FFFFFF, Yeşil: #4CAF50, Mavi: #2196F3, Turuncu: #FF9800
  },
  description: {
    type: String,
    default: ''
  },
  isActive: {
    type: Boolean,
    default: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Index - hızlı sorgulama için
roomSchema.index({ color: 1, isActive: 1 });

module.exports = mongoose.model('Room', roomSchema);
