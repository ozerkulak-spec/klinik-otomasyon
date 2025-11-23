const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const {
  getWorkingHours,
  createOrUpdateWorkingHours,
  getAllWorkingHours
} = require('../controllers/workingHoursController');

// Tüm çalışma saatlerini getir (Yönetici/Sekreter)
router.get('/', protect, authorize('yonetici', 'sekreter'), getAllWorkingHours);

// Belirli psikolog çalışma saatlerini getir
router.get('/:psychologistId', protect, getWorkingHours);

// Çalışma saatleri oluştur/güncelle
router.post('/', protect, createOrUpdateWorkingHours);

module.exports = router;
