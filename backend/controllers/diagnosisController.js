const diagnosisService = require('../services/diagnosisService');

async function listDiagnoses(req, res, next) {
  try {
    const data = await diagnosisService.getAllDiagnoses();
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function getDiagnosis(req, res, next) {
  try {
    const data = await diagnosisService.getDiagnosisById(req.params.id, req.user);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function createDiagnosis(req, res, next) {
  try {
    const data = await diagnosisService.addDiagnosis(req.body, req.user);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listDiagnoses,
  getDiagnosis,
  createDiagnosis,
};