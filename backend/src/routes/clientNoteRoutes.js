const express = require('express');
const router = express.Router();
const { authenticateToken, authorize } = require('../middleware/authMiddleware');
const clientNoteController = require('../controllers/clientNoteController');

// Tüm routelarda auth gerekli
router.use(authenticateToken);

// Not ekle
router.post('/', clientNoteController.createNote);

// Danışan notlarını listele
router.get('/client/:clientId', clientNoteController.getClientNotes);

// Not güncelle
router.put('/:id', clientNoteController.updateNote);

// Not sil
router.delete('/:id', clientNoteController.deleteNote);

module.exports = router;
