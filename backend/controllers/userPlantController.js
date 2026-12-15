const userPlantService = require('../services/userPlantService');

async function listPlants(req, res, next) {
  try {
    const data = await userPlantService.getAllUserPlants(req.user);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function getPlant(req, res, next) {
  try {
    const data = await userPlantService.getUserPlantById(req.params.id, req.user);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function createPlant(req, res, next) {
  try {
    const data = await userPlantService.addUserPlant(req.body, req.user);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function listPlantsNeedingWater(req, res, next) {
  try {
    const data = await userPlantService.getPlantsNeedingWater(req.params.userId, req.user);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function updatePlant(req, res, next) {
  try {
    const data = await userPlantService.updateWateringInterval(req.params.id, req.body, req.user);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  updatePlant,
  listPlants,
  getPlant,
  createPlant,
  listPlantsNeedingWater,
};