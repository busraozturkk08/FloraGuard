const express = require('express');
const { authenticateToken, authorizeRoles } = require('../middleware/authMiddleware');
const diagnosisController = require('../controllers/diagnosisController');

const router = express.Router();

router.use(authenticateToken);

router.get('/', authorizeRoles('admin'), diagnosisController.listDiagnoses);
router.get('/:id', diagnosisController.getDiagnosis);
router.post('/', diagnosisController.createDiagnosis);

module.exports = router;