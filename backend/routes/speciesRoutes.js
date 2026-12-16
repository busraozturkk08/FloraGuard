const express = require('express');
const { authenticateToken, authorizeRoles } = require('../middleware/authMiddleware');
const speciesController = require('../controllers/speciesController');

const router = express.Router();

router.get('/', speciesController.listSpecies);
router.get('/:id', speciesController.getSpecies);

// Tür kataloğunu yalnızca yönetici değiştirir (Y-01)
router.post('/', authenticateToken, authorizeRoles('admin'), speciesController.createSpecies);
router.put('/:id', authenticateToken, authorizeRoles('admin'), speciesController.updateSpecies);

module.exports = router;