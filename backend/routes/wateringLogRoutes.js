const express = require('express');
const { authenticateToken } = require('../middleware/authMiddleware');
const wateringLogController = require('../controllers/wateringLogController');

const router = express.Router();

router.get('/', wateringLogController.listWateringLogs);
router.get('/summary/:userPlantId', wateringLogController.getWateringSummary);
router.get('/:id', wateringLogController.getWateringLog);
router.post('/', authenticateToken, wateringLogController.createWateringLog);

module.exports = router;