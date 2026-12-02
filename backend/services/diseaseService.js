const diseaseRepository = require('../repositories/diseaseRepository');

async function getAllDiseases() {
  return diseaseRepository.findAllDiseases();
}

async function getDiseaseById(id) {
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    const err = new Error('Geçersiz hastalık ID değeri.');
    err.statusCode = 400;
    throw err;
  }

  const disease = await diseaseRepository.findDiseaseById(numericId);
  if (!disease) {
    const err = new Error('Hastalık kaydı bulunamadı.');
    err.statusCode = 404;
    throw err;
  }

  return disease;
}

module.exports = {
  getAllDiseases,
  getDiseaseById,
};