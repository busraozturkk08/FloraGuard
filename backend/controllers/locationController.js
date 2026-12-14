const locationService = require('../services/locationService');

async function listLocations(req, res, next) {
  try {
    const data = await locationService.getAllLocations(req.user);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function getLocation(req, res, next) {
  try {
    const data = await locationService.getLocationById(req.params.id, req.user);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function createLocation(req, res, next) {
  try {
    const data = await locationService.addLocation(req.body, req.user);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listLocations,
  getLocation,
  createLocation,
};