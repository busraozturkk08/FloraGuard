const wateringLogRepository = require('../repositories/wateringLogRepository');

function validateId(id, message = 'Geçersiz sulama kaydı ID değeri.') {
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    const err = new Error(message);
    err.statusCode = 400;
    throw err;
  }
  return numericId;
}

async function getAllWateringLogs() {
  return wateringLogRepository.findAllWateringLogs();
}

async function getWateringLogById(id) {
  const numericId = validateId(id);
  const log = await wateringLogRepository.findWateringLogById(numericId);
  if (!log) {
    const err = new Error('Sulama kaydı bulunamadı.');
    err.statusCode = 404;
    throw err;
  }
  return log;
}

async function addWateringLog(payload) {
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

  try {
    return await wateringLogRepository.createWateringLog({
      user_plant_id: userPlantId,
      amount_ml: amountMl,
      note: typeof payload.note === 'string' && payload.note.trim() ? payload.note.trim() : null,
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

async function getWateringSummaryByPlantId(userPlantId) {
  const numericId = validateId(userPlantId, 'Geçerli bir user_plant_id girilmelidir.');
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