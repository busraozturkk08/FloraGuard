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

module.exports = {
  listSpecies,
  getSpecies,
};