const diseaseService = require('../services/diseaseService');

async function listDiseases(req, res, next) {
  try {
    const data = await diseaseService.getAllDiseases();
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function getDisease(req, res, next) {
  try {
    const data = await diseaseService.getDiseaseById(req.params.id);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listDiseases,
  getDisease,
};