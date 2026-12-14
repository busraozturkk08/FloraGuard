const riskAlertRepository = require('../repositories/riskAlertRepository');
const userPlantRepository = require('../repositories/userPlantRepository');
const { httpError, parsePositiveId, getOwnedPlant } = require('./plantAccess');

function extractUserId(user) {
  const id = Number(user?.id ?? user?.userId ?? user?.sub);
  if (!Number.isInteger(id) || id <= 0) {
    throw httpError('Kimlik doğrulama bilgisi geçersiz.', 401);
  }
  return id;
}

async function getAllAlerts(currentUser) {
  const alerts = await riskAlertRepository.findAllAlerts();
  if (currentUser?.role === 'admin') {
    return alerts;
  }

  const userId = extractUserId(currentUser);
  const ownedPlantIds = new Set(await userPlantRepository.findUserPlantIdsByUserId(userId));
  return alerts.filter((alert) => ownedPlantIds.has(Number(alert.user_plant_id)));
}

async function getAlertById(id, currentUser) {
  const numericId = parsePositiveId(id, 'uyarı ID');
  const alert = await riskAlertRepository.findAlertById(numericId);
  if (!alert) {
    throw httpError('Uyarı kaydı bulunamadı.', 404);
  }

  await getOwnedPlant(alert.user_plant_id, currentUser);
  return alert;
}

async function markAsRead(id, currentUser) {
  const numericId = parsePositiveId(id, 'uyarı ID');
  const alert = await riskAlertRepository.findAlertById(numericId);
  if (!alert) {
    throw httpError('Uyarı kaydı bulunamadı.', 404);
  }

  await getOwnedPlant(alert.user_plant_id, currentUser);

  const updated = await riskAlertRepository.markAlertAsRead(numericId);
  if (!updated) {
    throw httpError('Uyarı kaydı bulunamadı.', 404);
  }
  return updated;
}

module.exports = {
  getAllAlerts,
  getAlertById,
  markAsRead,
};