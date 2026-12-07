const userPlantRepository = require('../repositories/userPlantRepository');

async function getAllUserPlants() {
  return userPlantRepository.findAllUserPlants();
}

async function getUserPlantById(id) {
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    const err = new Error('Geçersiz bitki ID değeri.');
    err.statusCode = 400;
    throw err;
  }

  const plant = await userPlantRepository.findUserPlantById(numericId);
  if (!plant) {
    const err = new Error('Kullanıcı bitkisi bulunamadı.');
    err.statusCode = 404;
    throw err;
  }

  return plant;
}

async function addUserPlant(payload) {
  const locationId = Number(payload.location_id);
  const speciesId = Number(payload.species_id);
  const nickname = typeof payload.nickname === 'string' ? payload.nickname.trim() : '';

  if (!Number.isInteger(locationId) || locationId <= 0) {
    const err = new Error('Geçerli bir location_id girilmelidir.');
    err.statusCode = 400;
    throw err;
  }

  if (!Number.isInteger(speciesId) || speciesId <= 0) {
    const err = new Error('Geçerli bir species_id girilmelidir.');
    err.statusCode = 400;
    throw err;
  }

  if (!nickname) {
    const err = new Error('Bitki için bir takma ad (nickname) girilmelidir.');
    err.statusCode = 400;
    throw err;
  }

  try {
    return await userPlantRepository.createUserPlant({
      location_id: locationId,
      species_id: speciesId,
      nickname,
      planted_at: payload.planted_at,
    });
  } catch (dbErr) {
    if (dbErr.code === 'P0001') {
      const err = new Error(dbErr.message);
      err.statusCode = 400;
      throw err;
    }
    throw dbErr;
  }
}

async function getPlantsNeedingWater(userId) {
  const numericUserId = Number(userId);
  if (!Number.isInteger(numericUserId) || numericUserId <= 0) {
    const err = new Error('Geçerli bir user_id girilmelidir.');
    err.statusCode = 400;
    throw err;
  }

  return userPlantRepository.findPlantsNeedingWater(numericUserId);
}

module.exports = {
  getAllUserPlants,
  getUserPlantById,
  addUserPlant,
  getPlantsNeedingWater,
};