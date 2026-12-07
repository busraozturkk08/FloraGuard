const express = require('express');
const speciesDiseaseController = require('../controllers/speciesDiseaseController');

const router = express.Router();

router.get('/', speciesDiseaseController.listSpeciesDiseases);
router.get('/species/:speciesId/risk', speciesDiseaseController.listRisksBySpecies);
router.get('/species/:speciesId', speciesDiseaseController.listBySpecies);
router.post('/', speciesDiseaseController.createSpeciesDisease);
router.delete('/', speciesDiseaseController.removeSpeciesDisease);

module.exports = router;