// Teşhis Servisi (SOAP) uçları. /api/symptom-diagnosis altına bağlanır.
const express = require('express');
const { authenticateToken } = require('../middleware/authMiddleware');
const controller = require('../controllers/symptomDiagnosisController');

const router = express.Router();

router.use(authenticateToken);

router.get('/symptoms', controller.listSymptoms);
router.post('/diagnose', controller.diagnose);
router.get('/diseases/:diseaseId/solution', controller.getSolution);
router.post('/save', controller.saveDiagnosis);
router.get('/plants/:userPlantId/history', controller.getHistory);

module.exports = router;
