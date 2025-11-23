const express = require('express');
const router = express.Router();
const { authenticateToken, authorize } = require('../middleware/authMiddleware');
const psychologistController = require('../controllers/psychologistController');

// Tüm routelarda auth gerekli ve sadece psikolog
router.use(authenticateToken);
router.use(authorize(['psikolog']));

// Profil
router.get('/profile', psychologistController.getMyProfile);
router.put('/profile', psychologistController.updateMyProfile);

// Dashboard
router.get('/dashboard/stats', psychologistController.getDashboardStats);

// Danışanlar
router.get('/clients', psychologistController.getMyClients);

// Seanslar
router.get('/sessions', psychologistController.getMySessions);

// Gelir ve Hakediş
router.get('/earnings', psychologistController.getMyEarnings);
router.get('/earnings/report', psychologistController.getEarningsReport);

// Notlar
router.post('/notes', psychologistController.addSessionNote);
router.get('/notes', psychologistController.getMyNotes);
router.put('/notes/:id', psychologistController.updateSessionNote);
router.delete('/notes/:id', psychologistController.deleteSessionNote);

// Takvim - Müsait değilim blokları
router.post('/unavailable', psychologistController.addUnavailableBlock);
router.delete('/unavailable/:id', psychologistController.removeUnavailableBlock);

module.exports = router;
