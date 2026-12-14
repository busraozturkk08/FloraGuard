const express = require('express');
const { authenticateToken } = require('../middleware/authMiddleware');
const dailyPlanController = require('../controllers/dailyPlanController');

const router = express.Router();

router.use(authenticateToken);

router.get('/', dailyPlanController.getDailyPlan);

module.exports = router;