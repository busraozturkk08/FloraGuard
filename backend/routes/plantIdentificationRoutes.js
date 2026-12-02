const express = require('express');
const plantIdentificationController = require('../controllers/plantIdentificationController');

const router = express.Router();

router.get('/', plantIdentificationController.listIdentifications);
router.get('/:id', plantIdentificationController.getIdentification);
router.post('/', plantIdentificationController.createIdentification);

module.exports = router;
