const express = require('express');
const { authenticateToken, authorizeRoles } = require('../middleware/authMiddleware');
const speciesDiseaseController = require('../controllers/speciesDiseaseController');

const router = express.Router();

router.use(authenticateToken);

router.get('/', speciesDiseaseController.listSpeciesDiseases);
router.get('/species/:speciesId/risk', speciesDiseaseController.listRisksBySpecies);
router.get('/species/:speciesId', speciesDiseaseController.listBySpecies);
router.post('/', authorizeRoles('admin'), speciesDiseaseController.createSpeciesDisease);
router.delete('/', authorizeRoles('admin'), speciesDiseaseController.removeSpeciesDisease);

module.exports = router;