const express = require('express');
const { authenticateToken, authorizeRoles } = require('../middleware/authMiddleware');
const diseaseController = require('../controllers/diseaseController');

const router = express.Router();

router.get('/', diseaseController.listDiseases);
router.get('/:id', diseaseController.getDisease);

// Hastalık kataloğunu yalnızca yönetici değiştirir
router.post('/', authenticateToken, authorizeRoles('admin'), diseaseController.createDisease);
router.put('/:id', authenticateToken, authorizeRoles('admin'), diseaseController.updateDisease);
router.delete('/:id', authenticateToken, authorizeRoles('admin'), diseaseController.deleteDisease);

module.exports = router;