const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const {
  getAvailableRooms,
  getAvailablePsychologists,
  getAvailableTimeSlots
} = require('../controllers/availabilityController');

// Müsaitlik kontrol endpoint'leri
router.get('/rooms', protect, authorize('yonetici', 'sekreter'), getAvailableRooms);
router.get('/psychologists', protect, authorize('yonetici', 'sekreter'), getAvailablePsychologists);
router.get('/time-slots', protect, authorize('yonetici', 'sekreter'), getAvailableTimeSlots);

module.exports = router;
