const express = require('express');
const router = express.Router();
const expenseController = require('../controllers/expenseController');
const { authenticateToken } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

/**
 * Yeni Gider Oluştur
 * POST /api/expenses
 * Sekreter: Sadece general gider ekleyebilir
 * Yönetici: Hem general hem secret gider ekleyebilir
 */
router.post(
  '/',
  authenticateToken,
  authorize(['sekreter', 'yonetici']),
  expenseController.createExpense
);

/**
 * Gider Listesi
 * GET /api/expenses
 * Sekreter: Sadece general giderleri görür
 * Yönetici: Tüm giderleri görür
 */
router.get(
  '/',
  authenticateToken,
  authorize(['sekreter', 'yonetici']),
  expenseController.getExpenses
);

/**
 * Tek Gider Detayı
 * GET /api/expenses/:id
 */
router.get(
  '/:id',
  authenticateToken,
  authorize(['sekreter', 'yonetici']),
  expenseController.getExpenseById
);

/**
 * Gider Güncelle
 * PUT /api/expenses/:id
 */
router.put(
  '/:id',
  authenticateToken,
  authorize(['sekreter', 'yonetici']),
  expenseController.updateExpense
);

/**
 * Gider Sil (Soft Delete)
 * DELETE /api/expenses/:id
 */
router.delete(
  '/:id',
  authenticateToken,
  authorize(['sekreter', 'yonetici']),
  expenseController.deleteExpense
);

/**
 * Gizli Gideri Onayla
 * POST /api/expenses/:id/approve
 * Yetki: Sadece yönetici
 */
router.post(
  '/:id/approve',
  authenticateToken,
  authorize(['yonetici']),
  expenseController.approveExpense
);

/**
 * Kategori Bazlı Gider Raporu
 * GET /api/expenses/report/by-category
 * Query params: startDate, endDate
 */
router.get(
  '/report/by-category',
  authenticateToken,
  authorize(['sekreter', 'yonetici']),
  expenseController.getExpensesByCategory
);

/**
 * Toplam Gider Raporu
 * GET /api/expenses/report/total
 * Query params: startDate, endDate, type
 */
router.get(
  '/report/total',
  authenticateToken,
  authorize(['sekreter', 'yonetici']),
  expenseController.getTotalExpenses
);

module.exports = router;
