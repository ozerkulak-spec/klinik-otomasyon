const express = require('express');
const router = express.Router();
const {
  getAllClients,
  getClient,
  createClient,
  updateClient,
  deleteClient,
  getClientStats
} = require('../controllers/clientController');
const { protect, authorize } = require('../middleware/auth');

// Tüm route'lar için authentication gerekli
router.use(protect);

// Danışan listesi ve oluşturma
router.route('/')
  .get(authorize('yonetici', 'sekreter'), getAllClients)
  .post(authorize('yonetici', 'sekreter'), createClient);

// Danışan detayları
router.route('/:id')
  .get(authorize('yonetici', 'sekreter', 'psikolog'), getClient)
  .put(authorize('yonetici', 'sekreter'), updateClient)
  .delete(authorize('yonetici'), deleteClient);

// Danışan istatistikleri
router.get('/:id/stats', authorize('yonetici', 'sekreter', 'psikolog'), getClientStats);

module.exports = router;
