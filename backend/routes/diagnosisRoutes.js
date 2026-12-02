const express = require('express');
const diagnosisController = require('../controllers/diagnosisController');

const router = express.Router();

router.get('/', diagnosisController.listDiagnoses);
router.get('/:id', diagnosisController.getDiagnosis);
router.post('/', diagnosisController.createDiagnosis);

module.exports = router;