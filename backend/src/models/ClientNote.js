const mongoose = require('mongoose');

const clientNoteSchema = new mongoose.Schema({
  // Danışan
  client: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Client',
    required: true
  },

  // Not içeriği
  content: {
    type: String,
    required: [true, 'Not içeriği gereklidir'],
    trim: true
  },

  // Not tipi
  type: {
    type: String,
    enum: ['general', 'admin_only'], // general: herkes görür, admin_only: sadece yönetici
    default: 'general'
  },

  // Not sahibi
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  // Güncelleme bilgisi
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },

  // Silinme durumu (soft delete)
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
clientNoteSchema.index({ client: 1, createdAt: -1 });
clientNoteSchema.index({ type: 1 });
clientNoteSchema.index({ isDeleted: 1 });

module.exports = mongoose.model('ClientNote', clientNoteSchema);
