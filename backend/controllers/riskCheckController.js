const riskCheckService = require('../services/riskCheckService');

// GET /api/risk/plants/:userPlantId/forecast
async function plantForecastRisk(req, res, next) {
  try {
    const data = await riskCheckService.checkPlantForecast(req.params.userPlantId, req.user);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

// GET /api/risk/species/:speciesId?temperature_c=20&humidity=85
async function speciesRisk(req, res, next) {
  try {
    const data = await riskCheckService.checkSpecies(
      req.params.speciesId,
      req.query.temperature_c,
      req.query.humidity
    );
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

module.exports = { plantForecastRisk, speciesRisk };
