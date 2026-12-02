const express = require('express');
const wateringLogController = require('../controllers/wateringLogController');

const router = express.Router();

router.get('/', wateringLogController.listWateringLogs);
router.get('/:id', wateringLogController.getWateringLog);
router.post('/', wateringLogController.createWateringLog);

module.exports = router;