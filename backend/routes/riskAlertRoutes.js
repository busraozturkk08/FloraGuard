const express = require('express');
const riskAlertController = require('../controllers/riskAlertController');

const router = express.Router();

router.get('/', riskAlertController.listAlerts);
router.get('/:id', riskAlertController.getAlert);
router.patch('/:id/read', riskAlertController.readAlert);

module.exports = router;