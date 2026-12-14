const express = require('express');
const { authenticateToken } = require('../middleware/authMiddleware');
const riskAlertController = require('../controllers/riskAlertController');

const router = express.Router();

router.use(authenticateToken);

router.get('/', riskAlertController.listAlerts);
router.get('/:id', riskAlertController.getAlert);
router.patch('/:id/read', riskAlertController.readAlert);

module.exports = router;