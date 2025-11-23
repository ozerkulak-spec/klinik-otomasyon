const express = require('express');
const router = express.Router();
const { authenticateToken, authorize } = require('../middleware/authMiddleware');
const paymentController = require('../controllers/paymentController');

// Tüm routelarda auth gerekli
router.use(authenticateToken);

// Ödeme ekle (yönetici ve sekreter)
router.post('/', authorize(['yonetici', 'sekreter']), paymentController.createPayment);

// Danışan ödemelerini listele
router.get('/client/:clientId', paymentController.getClientPayments);

// Danışan borç durumu
router.get('/client/:clientId/debt', paymentController.getClientDebtStatus);

// Ödeme iptal et (sadece yönetici)
router.delete('/:id', authorize(['yonetici']), paymentController.cancelPayment);

module.exports = router;
