const express = require('express');
const { authenticateToken } = require('../middleware/authMiddleware');
const plantIdentificationController = require('../controllers/plantIdentificationController');

const router = express.Router();

router.get('/', plantIdentificationController.listIdentifications);
router.get('/:id', plantIdentificationController.getIdentification);
router.post('/', authenticateToken, plantIdentificationController.createIdentification);

module.exports = router;
