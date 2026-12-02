const riskAlertRepository = require('../repositories/riskAlertRepository');

function validateId(id) {
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    const err = new Error('Geçersiz uyarı ID değeri.');
    err.statusCode = 400;
    throw err;
  }
  return numericId;
}

async function getAllAlerts() {
  return riskAlertRepository.findAllAlerts();
}

async function getAlertById(id) {
  const numericId = validateId(id);
  const alert = await riskAlertRepository.findAlertById(numericId);
  if (!alert) {
    const err = new Error('Uyarı kaydı bulunamadı.');
    err.statusCode = 404;
    throw err;
  }
  return alert;
}

async function markAsRead(id) {
  const numericId = validateId(id);
  const updated = await riskAlertRepository.markAlertAsRead(numericId);
  if (!updated) {
    const err = new Error('Uyarı kaydı bulunamadı.');
    err.statusCode = 404;
    throw err;
  }
  return updated;
}

module.exports = {
  getAllAlerts,
  getAlertById,
  markAsRead,
};