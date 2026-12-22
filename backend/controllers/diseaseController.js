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

async function createDisease(req, res, next) {
  try {
    const data = await diseaseService.addDisease(req.body);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function updateDisease(req, res, next) {
  try {
    const data = await diseaseService.updateDisease(req.params.id, req.body);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function deleteDisease(req, res, next) {
  try {
    const data = await diseaseService.removeDisease(req.params.id);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  createDisease,
  updateDisease,
  deleteDisease,
  listDiseases,
  getDisease,
};