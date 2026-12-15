const symptomRepository = require('../repositories/symptomRepository');

const BODY_PARTS = ['leaf', 'stem', 'root', 'whole_plant'];

function httpError(message, statusCode) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

async function addSymptom(body) {
  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  const bodyPart = body?.body_part;
  if (!name) throw httpError('Belirti adı (name) boş bırakılamaz.', 400);
  if (!BODY_PARTS.includes(bodyPart)) {
    throw httpError(`Bölge (body_part) şunlardan biri olmalıdır: ${BODY_PARTS.join(', ')}.`, 400);
  }
  return symptomRepository.createSymptom({ name, body_part: bodyPart });
}

// Silinen belirtinin hastalık bağlantıları (disease_symptoms) ON DELETE CASCADE ile birlikte silinir.
async function removeSymptom(id) {
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    throw httpError('Geçersiz belirti ID değeri.', 400);
  }
  const deleted = await symptomRepository.deleteSymptom(numericId);
  if (!deleted) throw httpError('Belirti bulunamadı.', 404);
  return deleted;
}

module.exports = { addSymptom, removeSymptom };
