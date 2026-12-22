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
    const data = await userPlantService.updateUserPlant(req.params.id, req.body, req.user);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function deletePlant(req, res, next) {
  try {
    const data = await userPlantService.removeUserPlant(req.params.id, req.user);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function setPlantPhoto(req, res, next) {
  try {
    const data = await userPlantService.setPlantPhoto(req.params.id, req.body, req.user);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function deletePlantPhoto(req, res, next) {
  try {
    const data = await userPlantService.removePlantPhoto(req.params.id, req.user);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  setPlantPhoto,
  deletePlantPhoto,
  updatePlant,
  deletePlant,
  listPlants,
  getPlant,
  createPlant,
  listPlantsNeedingWater,
};