const mongoose = require('mongoose');

const psychologistDocumentSchema = new mongoose.Schema({
  // Psikolog
  psychologist: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  // Belge bilgileri
  title: {
    type: String,
    required: true,
    trim: true
  },

  description: {
    type: String,
    trim: true
  },

  type: {
    type: String,
    enum: ['contract', 'diploma', 'certificate', 'license', 'other'],
    default: 'other'
  },

  // Dosya bilgileri
  fileName: {
    type: String,
    required: true
  },
  fileUrl: {
    type: String,
    required: true
  },
  fileSize: Number,
  mimeType: String,

  // Yükleyen
  uploadedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  // Görünürlük
  isVisible: {
    type: Boolean,
    default: true
  }

}, {
  timestamps: true
});

// Index'ler
psychologistDocumentSchema.index({ psychologist: 1, createdAt: -1 });
psychologistDocumentSchema.index({ type: 1 });

module.exports = mongoose.model('PsychologistDocument', psychologistDocumentSchema);
