const mongoose = require('mongoose');

// Psikolog çalışma günü ve saatleri
const workingHoursSchema = new mongoose.Schema({
  psychologist: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  
  // Haftalık çalışma pattern'i
  weeklySchedule: [{
    dayOfWeek: {
      type: Number,
      required: true,
      min: 0, // Pazar
      max: 6  // Cumartesi
    },
    timeSlots: [{
      startTime: {
        type: String, // "10:00" formatında
        required: true
      },
      endTime: {
        type: String, // "14:00" formatında
        required: true
      }
    }]
  }],
  
  // Yetkili olduğu odalar
  authorizedRooms: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Room',
    required: true
  }],
  
  // Varsayılan seans süresi (dakika)
  defaultSessionDuration: {
    type: Number,
    default: 50,
    min: 30,
    max: 120
  },
  
  // Aktif mi
  isActive: {
    type: Boolean,
    default: true
  },
  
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

// Index'ler
workingHoursSchema.index({ psychologist: 1 });
workingHoursSchema.index({ 'weeklySchedule.dayOfWeek': 1 });

module.exports = mongoose.model('WorkingHours', workingHoursSchema);
