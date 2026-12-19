const speciesService = require('../services/speciesService');
const speciesLookupService = require('../services/speciesLookupService');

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

// T-03: önce veritabanı, yoksa Perenual (external=1 ise doğrudan Perenual)
async function searchSpecies(req, res, next) {
  try {
    const data = await speciesLookupService.searchSpecies(req.query.q, { external: req.query.external === '1' });
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function importSpecies(req, res, next) {
  try {
    const data = await speciesLookupService.importSpecies(req.body?.external_id);
    res.status(data.created ? 201 : 200).json({ success: true, data });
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

async function reviewSpecies(req, res, next) {
  try {
    const data = await speciesService.reviewSpecies(req.params.id);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  reviewSpecies,
  searchSpecies,
  importSpecies,
  createSpecies,
  updateSpecies,
  listSpecies,
  getSpecies,
};