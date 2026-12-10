// Hava Servisi (Open-Meteo) uçları. /api/weather altına bağlanır.
const express = require('express');
const { authenticateToken, authorizeRoles } = require('../middleware/authMiddleware');
const weatherForecastController = require('../controllers/weatherForecastController');

const router = express.Router();

router.get('/forecast', authenticateToken, weatherForecastController.getForecast);
// Veritabanına yazar ve trigger ile tüm kullanıcılar için uyarı üretir: sadece admin
router.post('/refresh', authenticateToken, authorizeRoles('admin'), weatherForecastController.refresh);

module.exports = router;
