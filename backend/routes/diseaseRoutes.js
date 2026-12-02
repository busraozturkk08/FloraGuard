const express = require('express');
const diseaseController = require('../controllers/diseaseController');

const router = express.Router();

router.get('/', diseaseController.listDiseases);
router.get('/:id', diseaseController.getDisease);

module.exports = router;