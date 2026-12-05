const express = require('express');
const { authenticateToken } = require('../middleware/authMiddleware');
const riskAlertController = require('../controllers/riskAlertController');

const router = express.Router();

router.get('/', riskAlertController.listAlerts);
router.get('/:id', riskAlertController.getAlert);
router.patch('/:id/read', authenticateToken ,riskAlertController.readAlert);

module.exports = router;