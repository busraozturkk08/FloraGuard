const speciesDiseaseService = require('../services/speciesDiseaseService');

async function listSpeciesDiseases(req, res, next) {
  try {
    const data = await speciesDiseaseService.getAllSpeciesDiseases();
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function listBySpecies(req, res, next) {
  try {
    const data = await speciesDiseaseService.getDiseasesForSpecies(req.params.speciesId);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function listRisksBySpecies(req, res, next) {
  try {
    const data = await speciesDiseaseService.getDiseaseRisksForSpecies(
      req.params.speciesId,
      req.query.temp,
      req.query.humidity
    );
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function createSpeciesDisease(req, res, next) {
  try {
    const data = await speciesDiseaseService.linkSpeciesAndDisease(req.body);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function removeSpeciesDisease(req, res, next) {
  try {
    const data = await speciesDiseaseService.unlinkSpeciesAndDisease(req.body);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listSpeciesDiseases,
  listBySpecies,
  listRisksBySpecies,
  createSpeciesDisease,
  removeSpeciesDisease,
};