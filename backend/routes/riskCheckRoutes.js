// Risk Servisi (gRPC) uçları. /api/risk altına bağlanır.
const express = require('express');
const { authenticateToken } = require('../middleware/authMiddleware');
const controller = require('../controllers/riskCheckController');

const router = express.Router();

router.use(authenticateToken);

router.get('/plants/:userPlantId/forecast', controller.plantForecastRisk);
router.get('/species/:speciesId', controller.speciesRisk);

module.exports = router;
