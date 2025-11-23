const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const {
  createAppointment,
  getAppointments,
  getAppointment,
  updateAppointment,
  cancelAppointment
} = require('../controllers/appointmentController');

// Randevu oluştur (Sekreter/Yönetici)
router.post('/', protect, authorize('yonetici', 'sekreter'), createAppointment);

// Randevuları getir (herkes kendi yetkisine göre)
router.get('/', protect, getAppointments);

// Tek randevu detayı
router.get('/:id', protect, getAppointment);

// Randevu güncelle (Sekreter/Yönetici)
router.put('/:id', protect, authorize('yonetici', 'sekreter'), updateAppointment);

// Randevu iptal et
router.delete('/:id', protect, authorize('yonetici', 'sekreter'), cancelAppointment);

module.exports = router;
