const diseaseRepository = require('../repositories/diseaseRepository');

function httpError(message, statusCode) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

function parseId(id, label) {
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    throw httpError(`Geçersiz ${label} ID değeri.`, 400);
  }
  return numericId;
}

// Boş metni null'a, sayısal alanları sayıya çevirir; gövdede olmayan alanlara dokunmaz.
function cleanFields(body, columns, numericColumns) {
  const out = {};
  for (const c of columns) {
    if (!Object.prototype.hasOwnProperty.call(body || {}, c)) continue;
    let v = body[c];
    if (typeof v === 'string') v = v.trim();
    if (v === '' || v === undefined) v = null;
    if (v !== null && numericColumns.includes(c)) {
      const n = Number(v);
      if (!Number.isInteger(n)) throw httpError(`${c} tam sayı olmalıdır.`, 400);
      v = n;
    }
    out[c] = v;
  }
  return out;
}

const NUMERIC = ['risk_min_humidity', 'risk_max_humidity', 'risk_min_temp_c', 'risk_max_temp_c'];

function validateDisease(f, isCreate) {
  for (const k of ['name', 'symptoms', 'treatment']) {
    if ((isCreate || k in f) && !f[k]) {
      throw httpError('Ad, belirtiler ve çözüm (name, symptoms, treatment) boş bırakılamaz.', 400);
    }
  }
  for (const k of ['risk_min_humidity', 'risk_max_humidity']) {
    if (f[k] != null && (f[k] < 0 || f[k] > 100)) {
      throw httpError('Nem değerleri 0 ile 100 arasında olmalıdır.', 400);
    }
  }
  // Aralık kontrolünün tamamı (yalnızca bir ucu güncellenen kayıtlar dahil) veritabanındaki CHECK kısıtındadır.
  if (f.risk_min_humidity != null && f.risk_max_humidity != null && f.risk_max_humidity < f.risk_min_humidity) {
    throw httpError('En yüksek nem, en düşük nemden küçük olamaz.', 400);
  }
  if (f.risk_min_temp_c != null && f.risk_max_temp_c != null && f.risk_max_temp_c < f.risk_min_temp_c) {
    throw httpError('En yüksek sıcaklık, en düşük sıcaklıktan küçük olamaz.', 400);
  }
}

async function addDisease(body) {
  const f = cleanFields(body, diseaseRepository.DISEASE_COLUMNS, NUMERIC);
  validateDisease(f, true);
  return diseaseRepository.createDisease(f);
}

async function updateDisease(id, body) {
  const numericId = parseId(id, 'hastalık');
  const f = cleanFields(body, diseaseRepository.DISEASE_COLUMNS, NUMERIC);
  validateDisease(f, false);
  const updated = await diseaseRepository.updateDisease(numericId, f);
  if (!updated) throw httpError('Hastalık kaydı bulunamadı.', 404);
  return updated;
}

// Bağlı kayıtları veritabanı yönetir: tür/belirti eşleşmeleri ve risk uyarıları silinir (CASCADE),
// teşhis kayıtları kalır, yalnızca hastalık bağı boşalır (SET NULL).
async function removeDisease(id) {
  const deleted = await diseaseRepository.deleteDisease(parseId(id, 'hastalık'));
  if (!deleted) throw httpError('Hastalık kaydı bulunamadı.', 404);
  return deleted;
}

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
  addDisease,
  updateDisease,
  removeDisease,
};