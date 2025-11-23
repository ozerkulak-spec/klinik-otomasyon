const express = require('express');
const router = express.Router();
const auditController = require('../controllers/auditController');
const { authenticateToken } = require('../middleware/authMiddleware');
const { adminOnly } = require('../middleware/roleMiddleware');

/**
 * Audit Log Routes
 * 
 * Tüm endpoint'ler sadece yöneticiye açık (KVKK/GDPR)
 */

/**
 * Tüm audit logları
 * GET /api/audit/logs
 * Query params: startDate, endDate, userId, action, resourceType, success, sensitiveOnly, page, limit
 */
router.get(
  '/logs',
  authenticateToken,
  adminOnly,
  auditController.getAuditLogs
);

/**
 * Kullanıcı aktiviteleri
 * GET /api/audit/user/:userId
 */
router.get(
  '/user/:userId',
  authenticateToken,
  adminOnly,
  auditController.getUserActivity
);

/**
 * Kaynak geçmişi
 * GET /api/audit/resource/:resourceType/:resourceId
 */
router.get(
  '/resource/:resourceType/:resourceId',
  authenticateToken,
  adminOnly,
  auditController.getResourceHistory
);

/**
 * Güvenlik olayları
 * GET /api/audit/security
 */
router.get(
  '/security',
  authenticateToken,
  adminOnly,
  auditController.getSecurityEvents
);

/**
 * Hassas veri erişimleri
 * GET /api/audit/sensitive-access
 */
router.get(
  '/sensitive-access',
  authenticateToken,
  adminOnly,
  auditController.getSensitiveDataAccess
);

/**
 * Aktivite raporu
 * GET /api/audit/report/activity
 */
router.get(
  '/report/activity',
  authenticateToken,
  adminOnly,
  auditController.getActivityReport
);

/**
 * IP bazlı aktivite
 * GET /api/audit/ip/:ipAddress
 */
router.get(
  '/ip/:ipAddress',
  authenticateToken,
  adminOnly,
  auditController.getIpActivity
);

/**
 * Log export (CSV)
 * GET /api/audit/export
 */
router.get(
  '/export',
  authenticateToken,
  adminOnly,
  auditController.exportLogs
);

/**
 * Dashboard istatistikleri
 * GET /api/audit/stats
 */
router.get(
  '/stats',
  authenticateToken,
  adminOnly,
  auditController.getStats
);

module.exports = router;
