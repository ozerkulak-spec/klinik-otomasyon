const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/authMiddleware');
const clientProfileController = require('../controllers/clientProfileController');

// Tüm routelarda auth gerekli
router.use(authenticateToken);

// Danışan profili detayları
router.get('/:id/profile', clientProfileController.getClientProfile);

// Danışan profili güncelle (psikolog hariç)
router.put('/:id/profile', clientProfileController.updateClientProfile);

// Danışan randevuları
router.get('/:id/appointments', clientProfileController.getClientAppointments);

// Danışan psikolog geçmişi
router.get('/:id/psychologist-history', clientProfileController.getClientPsychologistHistory);

// Danışan sistem logları (sadece yönetici)
router.get('/:id/logs', clientProfileController.getClientLogs);

module.exports = router;
