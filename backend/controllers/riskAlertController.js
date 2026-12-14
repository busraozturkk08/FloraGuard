const riskAlertService = require('../services/riskAlertService');

async function listAlerts(req, res, next) {
  try {
    const data = await riskAlertService.getAllAlerts(req.user);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function getAlert(req, res, next) {
  try {
    const data = await riskAlertService.getAlertById(req.params.id, req.user);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function readAlert(req, res, next) {
  try {
    const data = await riskAlertService.markAsRead(req.params.id, req.user);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listAlerts,
  getAlert,
  readAlert,
};