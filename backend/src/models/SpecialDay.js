const mongoose = require('mongoose');

// Özel gün istisnaları (tatil, izin vb.)
const specialDaySchema = new mongoose.Schema({
  psychologist: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  date: {
    type: Date,
    required: [true, 'Tarih gereklidir']
  },
  type: {
    type: String,
    enum: ['off', 'custom'], // off: çalışmıyor, custom: özel saatler
    default: 'off'
  },
  
  // type='custom' ise özel saatler
  customTimeSlots: [{
    startTime: {
      type: String, // "10:00"
      required: function() { return this.type === 'custom'; }
    },
    endTime: {
      type: String, // "14:00"
      required: function() { return this.type === 'custom'; }
    }
  }],
  
  reason: {
    type: String,
    default: ''
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Index'ler - tarih ve psikolog bazlı hızlı sorgulama
specialDaySchema.index({ psychologist: 1, date: 1 });
specialDaySchema.index({ date: 1 });

module.exports = mongoose.model('SpecialDay', specialDaySchema);
