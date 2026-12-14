const express = require('express');
const { authenticateToken } = require('../middleware/authMiddleware');
const reminderController = require('../controllers/reminderController');

const router = express.Router();

router.use(authenticateToken);

router.get('/', reminderController.listReminders);
router.get('/:id', reminderController.getReminder);
router.post('/', reminderController.createReminder);
router.patch('/:id/sent', reminderController.sendReminder);

module.exports = router;