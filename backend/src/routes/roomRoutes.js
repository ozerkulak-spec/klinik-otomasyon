const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const {
  getAllRooms,
  createRoom,
  updateRoom,
  deleteRoom
} = require('../controllers/roomController');

// Public - Tüm odaları getir
router.get('/', protect, getAllRooms);

// Yönetici - Oda yönetimi
router.post('/', protect, authorize('yonetici'), createRoom);
router.put('/:id', protect, authorize('yonetici'), updateRoom);
router.delete('/:id', protect, authorize('yonetici'), deleteRoom);

module.exports = router;
