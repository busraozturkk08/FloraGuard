// Teşhis Servisi (SOAP) uçları. /api/symptom-diagnosis altına bağlanır.
const express = require('express');
const { authenticateToken, authorizeRoles } = require('../middleware/authMiddleware');
const controller = require('../controllers/symptomDiagnosisController');
const symptomController = require('../controllers/symptomController');

const router = express.Router();

router.use(authenticateToken);

router.get('/symptoms', controller.listSymptoms);
// Belirti kataloğu: okuma SOAP servisinden, yazma Gateway'den (servisler veritabanına yazmaz)
router.post('/symptoms', authorizeRoles('admin'), symptomController.createSymptom);
router.delete('/symptoms/:id', authorizeRoles('admin'), symptomController.deleteSymptom);
router.post('/diagnose', controller.diagnose);
router.get('/diseases/:diseaseId/solution', controller.getSolution);
router.post('/save', controller.saveDiagnosis);
router.get('/plants/:userPlantId/history', controller.getHistory);

module.exports = router;
