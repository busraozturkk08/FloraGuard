const wateringLogRepository = require('../repositories/wateringLogRepository');
const userPlantRepository = require('../repositories/userPlantRepository');

function validateId(id, message = 'Geçersiz sulama kaydı ID değeri.') {
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    const err = new Error(message);
    err.statusCode = 400;
    throw err;
  }
  return numericId;
}

function extractUserId(user) {
  const id = Number(user?.id ?? user?.userId ?? user?.sub);
  if (!Number.isInteger(id) || id <= 0) {
    const err = new Error('Kimlik doğrulama bilgisi geçersiz.');
    err.statusCode = 401;
    throw err;
  }
  return id;
}

async function assertPlantOwnership(userPlantId, currentUser) {
  if (!currentUser || currentUser.role === 'admin') {
    return;
  }

  const authUserId = extractUserId(currentUser);
  const ownerId = await userPlantRepository.findUserPlantOwnerId(userPlantId);

  if (ownerId === null) {
    const err = new Error('Belirtilen kullanıcı bitkisi bulunamadı.');
    err.statusCode = 404;
    throw err;
  }

  if (ownerId !== authUserId) {
    const err = new Error('Bu bitkiye ait sulama verilerine erişim veya işlem yapma yetkiniz bulunmuyor.');
    err.statusCode = 403;
    throw err;
  }
}

async function getAllWateringLogs(currentUser = null) {
  const logs = await wateringLogRepository.findAllWateringLogs();
  if (!currentUser || currentUser.role === 'admin') {
    return logs;
  }

  const authUserId = extractUserId(currentUser);
  const ownedPlantIds = new Set(await userPlantRepository.findUserPlantIdsByUserId(authUserId));
  return logs.filter((log) => ownedPlantIds.has(Number(log.user_plant_id)));
}

async function getWateringLogById(id, currentUser = null) {
  const numericId = validateId(id);
  const log = await wateringLogRepository.findWateringLogById(numericId);
  if (!log) {
    const err = new Error('Sulama kaydı bulunamadı.');
    err.statusCode = 404;
    throw err;
  }

  await assertPlantOwnership(Number(log.user_plant_id), currentUser);
  return log;
}

async function addWateringLog(payload, currentUser = null) {
  const userPlantId = Number(payload.user_plant_id);
  const amountMl = Number(payload.amount_ml);

  if (!Number.isInteger(userPlantId) || userPlantId <= 0) {
    const err = new Error('Geçerli bir user_plant_id girilmelidir.');
    err.statusCode = 400;
    throw err;
  }

  if (!Number.isInteger(amountMl) || amountMl <= 0) {
    const err = new Error('Geçerli bir su miktarı (amount_ml) girilmelidir.');
    err.statusCode = 400;
    throw err;
  }

  await assertPlantOwnership(userPlantId, currentUser);

  try {
    const created = await wateringLogRepository.createWateringLog({
      user_plant_id: userPlantId,
      amount_ml: amountMl,
      note: typeof payload.note === 'string' && payload.note.trim() ? payload.note.trim() : null,
    });

    if (!created) {
      const err = new Error('Sulama kaydı oluşturulamadı.');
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

async function getWateringSummaryByPlantId(userPlantId, currentUser = null) {
  const numericId = validateId(userPlantId, 'Geçerli bir user_plant_id girilmelidir.');
  await assertPlantOwnership(numericId, currentUser);

  const summary = await wateringLogRepository.findWateringSummaryByPlantId(numericId);
  if (!summary) {
    const err = new Error('Bitki sulama özeti bulunamadı.');
    err.statusCode = 404;
    throw err;
  }
  return summary;
}

module.exports = {
  getAllWateringLogs,
  getWateringLogById,
  addWateringLog,
  getWateringSummaryByPlantId,
};