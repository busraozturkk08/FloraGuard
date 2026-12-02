const plantIdentificationRepository = require('../repositories/plantIdentificationRepository');

function validateId(id) {
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    const err = new Error('Geçersiz bitki tanımlama ID değeri.');
    err.statusCode = 400;
    throw err;
  }
  return numericId;
}

async function getAllIdentifications() {
  return plantIdentificationRepository.findAllIdentifications();
}

async function getIdentificationById(id) {
  const numericId = validateId(id);
  const item = await plantIdentificationRepository.findIdentificationById(numericId);
  if (!item) {
    const err = new Error('Bitki tanımlama kaydı bulunamadı.');
    err.statusCode = 404;
    throw err;
  }
  return item;
}

async function addIdentification(payload) {
  const userId = Number(payload.user_id);
  const speciesId =
    payload.species_id !== undefined && payload.species_id !== null
      ? Number(payload.species_id)
      : null;
  const imagePath = typeof payload.image_path === 'string' ? payload.image_path.trim() : '';
  const confidence =
    payload.confidence !== undefined && payload.confidence !== null
      ? Number(payload.confidence)
      : null;
  const status =
    typeof payload.status === 'string' && payload.status.trim()
      ? payload.status.trim()
      : 'pending';

  if (!Number.isInteger(userId) || userId <= 0) {
    const err = new Error('Geçerli bir user_id girilmelidir.');
    err.statusCode = 400;
    throw err;
  }

  if (speciesId !== null && (!Number.isInteger(speciesId) || speciesId <= 0)) {
    const err = new Error('Geçerli bir species_id girilmelidir.');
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

  return plantIdentificationRepository.createIdentification({
    user_id: userId,
    species_id: speciesId,
    image_path: imagePath,
    llm_raw_result: payload.llm_raw_result || null,
    confidence,
    status,
  });
}

module.exports = {
  getAllIdentifications,
  getIdentificationById,
  addIdentification,
};