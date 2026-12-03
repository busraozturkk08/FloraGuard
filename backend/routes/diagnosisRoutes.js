const express = require('express');
const { authenticateToken } = require('../middleware/authMiddleware');
const diagnosisController = require('../controllers/diagnosisController');

const router = express.Router();

router.get('/', diagnosisController.listDiagnoses);
router.get('/:id', diagnosisController.getDiagnosis);
router.post('/',authenticateToken, diagnosisController.createDiagnosis);

module.exports = router;