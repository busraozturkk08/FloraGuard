const userPlantRepository = require('../repositories/userPlantRepository');
const { getOwnedPlant } = require('./plantAccess');

function extractUserId(user) {
  const id = Number(user?.id ?? user?.userId ?? user?.sub);
  if (!Number.isInteger(id) || id <= 0) {
    const err = new Error('Kimlik doğrulama bilgisi geçersiz.');
    err.statusCode = 401;
    throw err;
  }
  return id;
}

async function getAllUserPlants(currentUser = null) {
  const allPlants = await userPlantRepository.findAllUserPlants();
  if (!currentUser || currentUser.role === 'admin') {
    return allPlants;
  }

  const authUserId = extractUserId(currentUser);
  const ownedIds = new Set(await userPlantRepository.findUserPlantIdsByUserId(authUserId));
  return allPlants.filter((plant) => ownedIds.has(Number(plant.user_plant_id ?? plant.id)));
}

async function getUserPlantById(id, currentUser = null) {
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

  if (currentUser && currentUser.role !== 'admin') {
    const authUserId = extractUserId(currentUser);
    const ownerId = await userPlantRepository.findUserPlantOwnerId(numericId);
    if (ownerId !== null && ownerId !== authUserId) {
      const err = new Error('Bu bitki kaydına erişim yetkiniz bulunmuyor.');
      err.statusCode = 403;
      throw err;
    }
  }

  return plant;
}

async function addUserPlant(payload, currentUser = null) {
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

  if (currentUser && currentUser.role !== 'admin') {
    const authUserId = extractUserId(currentUser);
    const locationOwnerId = await userPlantRepository.findLocationOwnerId(locationId);

    if (locationOwnerId === null) {
      const err = new Error('Belirtilen konum kaydı bulunamadı.');
      err.statusCode = 404;
      throw err;
    }

    if (locationOwnerId !== authUserId) {
      const err = new Error('Başka bir kullanıcıya ait konuma bitki ekleyemezsiniz.');
      err.statusCode = 403;
      throw err;
    }
  }

  try {
    const created = await userPlantRepository.createUserPlant({
      location_id: locationId,
      species_id: speciesId,
      nickname,
      planted_at: payload.planted_at,
    });

    if (!created) {
      const err = new Error('Bitki kaydı oluşturulamadı.');
      err.statusCode = 500;
      throw err;
    }

    return created;
  } catch (dbErr) {
    if (dbErr.code === 'P0001') {
      const err = new Error(dbErr.message);
      err.statusCode = 400;
      throw err;
    }
    throw dbErr;
  }
}

async function getPlantsNeedingWater(userId, currentUser = null) {
  const numericUserId = Number(userId);
  if (!Number.isInteger(numericUserId) || numericUserId <= 0) {
    const err = new Error('Geçerli bir user_id girilmelidir.');
    err.statusCode = 400;
    throw err;
  }

  if (currentUser && currentUser.role !== 'admin') {
    const authUserId = extractUserId(currentUser);
    if (authUserId !== numericUserId) {
      const err = new Error('Başka bir kullanıcının sulama listesine erişim yetkiniz bulunmuyor.');
      err.statusCode = 403;
      throw err;
    }
  }

  return userPlantRepository.findPlantsNeedingWater(numericUserId);
}

async function updateWateringInterval(id, payload, currentUser) {
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    const err = new Error('Geçersiz bitki ID değeri.');
    err.statusCode = 400;
    throw err;
  }
  if (!payload || !Object.prototype.hasOwnProperty.call(payload, 'watering_interval_days')) {
    const err = new Error('Güncellenecek alan (watering_interval_days) gönderilmedi.');
    err.statusCode = 400;
    throw err;
  }
  const raw = payload.watering_interval_days;
  const days = raw === null || raw === '' ? null : Number(raw);
  if (days !== null && (!Number.isInteger(days) || days <= 0)) {
    const err = new Error("Sulama aralığı 0'dan büyük bir tam sayı olmalıdır (türün varsayılanına dönmek için null).");
    err.statusCode = 400;
    throw err;
  }

  await getOwnedPlant(numericId, currentUser); // yoksa 404, başkasınınsa 403
  await userPlantRepository.updateWateringInterval(numericId, days);
  return userPlantRepository.findUserPlantById(numericId);
}

module.exports = {
  updateWateringInterval,
  getAllUserPlants,
  getUserPlantById,
  addUserPlant,
  getPlantsNeedingWater,
};