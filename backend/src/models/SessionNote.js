const mongoose = require('mongoose');

const sessionNoteSchema = new mongoose.Schema({
  // Psikolog
  psychologist: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  // İlişkili randevu (varsa)
  appointment: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Appointment'
  },

  // Danışan
  client: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Client'
  },

  // Not içeriği
  content: {
    type: String,
    required: true,
    trim: true
  },

  // Not tipi
  type: {
    type: String,
    enum: ['session_note', 'planning_note', 'private_note'],
    default: 'session_note'
  },

  // Seans tarihi (varsa)
  sessionDate: Date,

  // Durum
  isDeleted: {
    type: Boolean,
    default: false
  },
  deletedAt: Date

}, {
  timestamps: true
});

// Index'ler
sessionNoteSchema.index({ psychologist: 1, createdAt: -1 });
sessionNoteSchema.index({ appointment: 1 });
sessionNoteSchema.index({ client: 1 });
sessionNoteSchema.index({ type: 1 });
sessionNoteSchema.index({ isDeleted: 1 });

module.exports = mongoose.model('SessionNote', sessionNoteSchema);
