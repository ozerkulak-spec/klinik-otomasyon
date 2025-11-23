const mongoose = require('mongoose');

const appointmentSchema = new mongoose.Schema({
  // Danışan referansı (Client modeli ile ilişki)
  client: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Client',
    required: false // Geçici - mevcut randevular için
  },
  
  // Danışan bilgisi (client yoksa kullanılır)
  clientName: {
    type: String,
    required: function() {
      return !this.client; // client yoksa zorunlu
    },
    trim: true
  },
  clientPhone: {
    type: String,
    required: function() {
      return !this.client; // client yoksa zorunlu
    },
    trim: true
  },
  
  // Psikolog
  psychologist: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Psikolog gereklidir']
  },
  
  // Oda
  room: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Room',
    required: [true, 'Oda gereklidir']
  },
  
  // Tarih ve saat
  date: {
    type: Date,
    required: [true, 'Tarih gereklidir']
  },
  startTime: {
    type: String, // "10:00"
    required: [true, 'Başlangıç saati gereklidir']
  },
  endTime: {
    type: String, // "10:50"
    required: [true, 'Bitiş saati gereklidir']
  },
  
  // Seans süresi (dakika)
  duration: {
    type: Number,
    required: true,
    default: 50
  },
  
  // Durum
  status: {
    type: String,
    enum: ['scheduled', 'completed', 'cancelled', 'no-show'],
    default: 'scheduled'
  },
  
  // Notlar
  notes: {
    type: String,
    default: ''
  },
  
  // Finansal bilgi (SessionFinance modeli ile ilişki)
  sessionFinance: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'SessionFinance'
  },

  // Ödeme bilgisi (geriye dönük uyumluluk için)
  isPaid: {
    type: Boolean,
    default: false
  },
  price: {
    type: Number,
    default: 0
  },
  
  // Kim oluşturdu
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  
  // İptal bilgisi
  cancelledAt: Date,
  cancelledBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  cancellationReason: String,
  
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

// Index'ler - performans için
appointmentSchema.index({ date: 1, startTime: 1 });
appointmentSchema.index({ psychologist: 1, date: 1 });
appointmentSchema.index({ room: 1, date: 1 });
appointmentSchema.index({ status: 1 });

// Çakışma kontrolü için compound index
appointmentSchema.index({ 
  psychologist: 1, 
  date: 1, 
  startTime: 1, 
  endTime: 1,
  status: 1 
});

appointmentSchema.index({ 
  room: 1, 
  date: 1, 
  startTime: 1, 
  endTime: 1,
  status: 1 
});

module.exports = mongoose.model('Appointment', appointmentSchema);
