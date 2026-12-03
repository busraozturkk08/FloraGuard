const express = require('express');
const { authenticateToken } = require('../middleware/authMiddleware');
const wateringLogController = require('../controllers/wateringLogController');

const router = express.Router();

router.get('/', wateringLogController.listWateringLogs);
router.get('/:id', wateringLogController.getWateringLog);
router.post('/',authenticateToken, wateringLogController.createWateringLog);

module.exports = router;