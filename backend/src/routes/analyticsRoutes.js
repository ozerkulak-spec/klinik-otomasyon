const express = require('express');
const router = express.Router();
const analyticsController = require('../controllers/analyticsController');
const { authenticateToken } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

/**
 * Yönetici Dashboard - Kapsamlı İstatistikler
 * GET /api/analytics/admin-dashboard
 * Yetki: Sadece yönetici
 */
router.get(
  '/admin-dashboard',
  authenticateToken,
  authorize(['yonetici']),
  analyticsController.getAdminDashboard
);

/**
 * Sekreter Dashboard - Günlük İşlemler
 * GET /api/analytics/secretary-dashboard
 * Yetki: Sekreter ve yönetici
 */
router.get(
  '/secretary-dashboard',
  authenticateToken,
  authorize(['sekreter', 'yonetici']),
  analyticsController.getSecretaryDashboard
);

/**
 * Oda Bazlı Ciro Raporu
 * GET /api/analytics/room-revenue
 * Yetki: Yönetici
 */
router.get(
  '/room-revenue',
  authenticateToken,
  authorize(['yonetici']),
  analyticsController.getRoomRevenue
);

/**
 * Psikolog Bazlı Ciro Raporu
 * GET /api/analytics/psychologist-revenue
 * Yetki: Yönetici
 */
router.get(
  '/psychologist-revenue',
  authenticateToken,
  authorize(['yonetici']),
  analyticsController.getPsychologistRevenue
);

/**
 * Danışan Dönüşüm Oranları
 * GET /api/analytics/client-conversion
 * Yetki: Yönetici
 */
router.get(
  '/client-conversion',
  authenticateToken,
  authorize(['yonetici']),
  analyticsController.getClientConversion
);

module.exports = router;
