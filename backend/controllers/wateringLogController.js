const wateringLogService = require('../services/wateringLogService');

async function listWateringLogs(req, res, next) {
  try {
    const data = await wateringLogService.getAllWateringLogs();
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function getWateringLog(req, res, next) {
  try {
    const data = await wateringLogService.getWateringLogById(req.params.id);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function createWateringLog(req, res, next) {
  try {
    const data = await wateringLogService.addWateringLog(req.body);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function getWateringSummary(req, res, next) {
  try {
    const data = await wateringLogService.getWateringSummaryByPlantId(req.params.userPlantId);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listWateringLogs,
  getWateringLog,
  createWateringLog,
  getWateringSummary,
};