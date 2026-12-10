const symptomDiagnosisService = require('../services/symptomDiagnosisService');

async function listSymptoms(req, res, next) {
  try {
    const data = await symptomDiagnosisService.listSymptoms();
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function diagnose(req, res, next) {
  try {
    const data = await symptomDiagnosisService.diagnose(req.body || {}, req.user);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function getSolution(req, res, next) {
  try {
    const data = await symptomDiagnosisService.getSolution(req.params.diseaseId);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function saveDiagnosis(req, res, next) {
  try {
    const data = await symptomDiagnosisService.saveDiagnosis(req.body || {}, req.user);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function getHistory(req, res, next) {
  try {
    const data = await symptomDiagnosisService.getHistory(req.params.userPlantId, req.user);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

module.exports = { listSymptoms, diagnose, getSolution, saveDiagnosis, getHistory };
