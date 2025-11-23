const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const {
  createSpecialDay,
  getSpecialDays,
  deleteSpecialDay
} = require('../controllers/specialDayController');

// Özel gün ekle
router.post('/', protect, createSpecialDay);

// Psikolog özel günlerini getir
router.get('/:psychologistId', protect, getSpecialDays);

// Özel gün sil
router.delete('/:id', protect, deleteSpecialDay);

module.exports = router;
