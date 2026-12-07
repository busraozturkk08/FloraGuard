const userPlantService = require('../services/userPlantService');

async function listPlants(req, res, next) {
  try {
    const data = await userPlantService.getAllUserPlants();
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function getPlant(req, res, next) {
  try {
    const data = await userPlantService.getUserPlantById(req.params.id);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function createPlant(req, res, next) {
  try {
    const data = await userPlantService.addUserPlant(req.body);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function listPlantsNeedingWater(req, res, next) {
  try {
    const data = await userPlantService.getPlantsNeedingWater(req.params.userId);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listPlants,
  getPlant,
  createPlant,
  listPlantsNeedingWater,
};