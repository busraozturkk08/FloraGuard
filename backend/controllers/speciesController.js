const speciesService = require('../services/speciesService');

async function listSpecies(req, res, next) {
  try {
    const data = await speciesService.getAllSpecies();
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function getSpecies(req, res, next) {
  try {
    const data = await speciesService.getSpeciesById(req.params.id);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function createSpecies(req, res, next) {
  try {
    const data = await speciesService.addSpecies(req.body);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function updateSpecies(req, res, next) {
  try {
    const data = await speciesService.updateSpecies(req.params.id, req.body);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  createSpecies,
  updateSpecies,
  listSpecies,
  getSpecies,
};