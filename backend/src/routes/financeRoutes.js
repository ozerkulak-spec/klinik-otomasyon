const express = require('express');
const router = express.Router();
const financeController = require('../controllers/financeController');
const { authenticateToken } = require('../middleware/auth');
const { authorize } = require('../middleware/roleAuth');

// Tüm route'lar kimlik doğrulaması gerektirir
router.use(authenticateToken);

/**
 * Danışandan ödeme al (Sekreter veya Yönetici)
 * POST /api/finance/receive-payment
 */
router.post(
  '/receive-payment',
  authorize(['sekreter', 'yonetici']),
  financeController.receivePayment
);

/**
 * Psikoloğa toplu ödeme yap (Sadece Yönetici)
 * POST /api/finance/pay-psychologist
 */
router.post(
  '/pay-psychologist',
  authorize(['yonetici']),
  financeController.payToPsychologist
);

/**
 * Psikoloğun bekleyen hakedişlerini listele (Yönetici)
 * GET /api/finance/psychologist-pending/:psychologistId
 */
router.get(
  '/psychologist-pending/:psychologistId',
  authorize(['yonetici']),
  financeController.getPsychologistPending
);

/**
 * Danışanın toplam borcunu ve ödeme geçmişini getir (Tüm roller)
 * GET /api/finance/client-debt/:clientId
 */
router.get(
  '/client-debt/:clientId',
  authorize(['yonetici', 'sekreter', 'psikolog']),
  financeController.getClientDebt
);

/**
 * Seans finans detaylarını getir (Tüm roller)
 * GET /api/finance/session/:sessionFinanceId
 */
router.get(
  '/session/:sessionFinanceId',
  authorize(['yonetici', 'sekreter', 'psikolog']),
  financeController.getSessionFinance
);

/**
 * Psikoloğa yapılan ödemeleri listele (Yönetici ve ilgili Psikolog)
 * GET /api/finance/psychologist-payments/:psychologistId
 */
router.get(
  '/psychologist-payments/:psychologistId',
  authorize(['yonetici', 'psikolog']),
  financeController.getPsychologistPayments
);

/**
 * Finansal özet rapor (Sadece Yönetici)
 * GET /api/finance/summary
 */
router.get(
  '/summary',
  authorize(['yonetici']),
  financeController.getFinancialSummary
);

module.exports = router;
