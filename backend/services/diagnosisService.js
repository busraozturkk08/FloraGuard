const diagnosisRepository = require('../repositories/diagnosisRepository');

function validateId(id) {
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    const err = new Error('Geçersiz teşhis ID değeri.');
    err.statusCode = 400;
    throw err;
  }
  return numericId;
}

async function getAllDiagnoses() {
  return diagnosisRepository.findAllDiagnoses();
}

async function getDiagnosisById(id) {
  const numericId = validateId(id);
  const diagnosis = await diagnosisRepository.findDiagnosisById(numericId);
  if (!diagnosis) {
    const err = new Error('Teşhis kaydı bulunamadı.');
    err.statusCode = 404;
    throw err;
  }
  return diagnosis;
}

async function addDiagnosis(payload) {
  const userPlantId = Number(payload.user_plant_id);
  const diseaseId =
    payload.disease_id !== undefined && payload.disease_id !== null
      ? Number(payload.disease_id)
      : null;
  const imagePath = typeof payload.image_path === 'string' ? payload.image_path.trim() : '';
  const confidence =
    payload.confidence !== undefined && payload.confidence !== null
      ? Number(payload.confidence)
      : null;
  const status = typeof payload.status === 'string' && payload.status.trim()
    ? payload.status.trim()
    : 'pending';

  if (!Number.isInteger(userPlantId) || userPlantId <= 0) {
    const err = new Error('Geçerli bir user_plant_id girilmelidir.');
    err.statusCode = 400;
    throw err;
  }

  if (diseaseId !== null && (!Number.isInteger(diseaseId) || diseaseId <= 0)) {
    const err = new Error('Geçerli bir disease_id girilmelidir.');
    err.statusCode = 400;
    throw err;
  }

  if (!imagePath) {
    const err = new Error('Görsel yolu (image_path) girilmelidir.');
    err.statusCode = 400;
    throw err;
  }

  if (confidence !== null && (Number.isNaN(confidence) || confidence < 0 || confidence > 100)) {
    const err = new Error('Geçerli bir güven skoru (confidence) girilmelidir.');
    err.statusCode = 400;
    throw err;
  }

  return diagnosisRepository.createDiagnosis({
    user_plant_id: userPlantId,
    disease_id: diseaseId,
    image_path: imagePath,
    llm_raw_result: payload.llm_raw_result || null,
    confidence,
    status,
  });
}

module.exports = {
  getAllDiagnoses,
  getDiagnosisById,
  addDiagnosis,
};