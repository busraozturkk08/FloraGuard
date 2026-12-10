const weatherForecastService = require('../services/weatherForecastService');

// GET /api/weather/forecast?city=İzmir
async function getForecast(req, res, next) {
  try {
    const data = await weatherForecastService.getForecast(req.query.city);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

// POST /api/weather/refresh   body: { city? }  (city yoksa tüm şehirler)
async function refresh(req, res, next) {
  try {
    const city = req.body && req.body.city;
    const data = city
      ? await weatherForecastService.refreshCity(city)
      : await weatherForecastService.refreshAllCities();
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

module.exports = { getForecast, refresh };
