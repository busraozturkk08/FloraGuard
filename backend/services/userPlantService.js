const userPlantRepository = require('../repositories/userPlantRepository');
const { decodeImage, saveImage, deleteImage } = require('../utils/imageStore');
const { httpError, parsePositiveId, getOwnedPlant } = require('./plantAccess');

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

// Kısmi güncelleme: gövdede hangi alan varsa yalnızca o değişir.
async function updateUserPlant(id, payload, currentUser) {
  const numericId = parsePositiveId(id, 'bitki ID');
  const has = (key) => Object.prototype.hasOwnProperty.call(payload || {}, key);
  const fields = {};

  if (has('nickname')) {
    const nickname = typeof payload.nickname === 'string' ? payload.nickname.trim() : '';
    if (!nickname) throw httpError('Takma ad (nickname) boş bırakılamaz.', 400);
    if (nickname.length > 100) throw httpError('Takma ad en fazla 100 karakter olabilir.', 400);
    fields.nickname = nickname;
  }

  if (has('watering_interval_days')) {
    const raw = payload.watering_interval_days;
    const days = raw === null || raw === '' ? null : Number(raw);
    if (days !== null && (!Number.isInteger(days) || days <= 0)) {
      throw httpError(
        "Sulama aralığı 0'dan büyük bir tam sayı olmalıdır (türün varsayılanına dönmek için null).",
        400
      );
    }
    fields.watering_interval_days = days;
  }

  if (has('location_id')) {
    fields.location_id = parsePositiveId(payload.location_id, 'location_id');
  }

  if (Object.keys(fields).length === 0) {
    throw httpError('Güncellenecek alan gönderilmedi (nickname, location_id, watering_interval_days).', 400);
  }

  const owned = await getOwnedPlant(numericId, currentUser); // yoksa 404, başkasınınsa 403
  if (fields.location_id) {
    await assertCanMove(numericId, owned.user_id, fields.location_id);
  }

  await userPlantRepository.updateUserPlant(numericId, fields);
  return userPlantRepository.findUserPlantById(numericId);
}

// Taşıma kuralları: konum bitkinin sahibine ait olmalı ve türün ortamına uymalı.
// Ortam kuralı eklemede sp_add_user_plant içinde; UPDATE prosedürden geçmediği için burada da kontrol edilir.
async function assertCanMove(plantId, ownerId, locationId) {
  const location = await userPlantRepository.findLocationForMove(locationId);
  if (!location) throw httpError('Belirtilen konum kaydı bulunamadı.', 404);
  if (Number(location.user_id) !== Number(ownerId)) {
    throw httpError('Bitki, başka bir kullanıcıya ait konuma taşınamaz.', 403);
  }
  const { habitat } = await userPlantRepository.findUserPlantById(plantId);
  if (habitat === 'indoor' && location.location_type === 'outdoor') {
    throw httpError('Bu tür sadece iç mekânda yetişir, dış mekân alanına taşınamaz.', 400);
  }
  if (habitat === 'outdoor' && location.location_type === 'indoor') {
    throw httpError('Bu tür sadece dış mekânda yetişir, iç mekân alanına taşınamaz.', 400);
  }
}

async function removeUserPlant(id, currentUser) {
  const numericId = parsePositiveId(id, 'bitki ID');
  await getOwnedPlant(numericId, currentUser);
  const deleted = await userPlantRepository.deleteUserPlant(numericId);
  if (!deleted) throw httpError('Kullanıcı bitkisi bulunamadı.', 404);
  await deleteImage(deleted.photo_path);
  return { id: deleted.id, nickname: deleted.nickname };
}

// B-05: bitkinin fotoğrafı. Yeni fotoğraf eskisinin yerine geçer, eski dosya silinir.
async function setPlantPhoto(id, payload, currentUser) {
  const numericId = parsePositiveId(id, 'bitki ID');
  await getOwnedPlant(numericId, currentUser);
  const photoPath = await saveImage(decodeImage(payload?.image_base64));
  await swapPhoto(numericId, photoPath);
  return userPlantRepository.findUserPlantById(numericId);
}

async function removePlantPhoto(id, currentUser) {
  const numericId = parsePositiveId(id, 'bitki ID');
  await getOwnedPlant(numericId, currentUser);
  await swapPhoto(numericId, null);
  return userPlantRepository.findUserPlantById(numericId);
}

async function swapPhoto(plantId, newPath) {
  let replaced;
  try {
    replaced = await userPlantRepository.replacePhotoPath(plantId, newPath);
    if (!replaced) throw httpError('Kullanıcı bitkisi bulunamadı.', 404);
  } catch (error) {
    await deleteImage(newPath);
    throw error;
  }
  await deleteImage(replaced.old_path);
}

module.exports = {
  setPlantPhoto,
  removePlantPhoto,
  updateUserPlant,
  removeUserPlant,
  getAllUserPlants,
  getUserPlantById,
  addUserPlant,
  getPlantsNeedingWater,
};