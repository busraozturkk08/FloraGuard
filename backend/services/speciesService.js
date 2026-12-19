const speciesRepository = require('../repositories/speciesRepository');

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

const LIGHT_NEEDS = ['low', 'medium', 'high'];
const SOIL_TYPES = ['sandy', 'loamy', 'peaty', 'well_drained', 'orchid_bark'];
const HABITATS = ['indoor', 'outdoor', 'both'];

function validateSpecies(f, isCreate) {
  if (isCreate || 'common_name' in f) {
    if (!f.common_name) throw httpError('Tür adı (common_name) boş bırakılamaz.', 400);
  }
  if (isCreate || 'watering_interval_days' in f) {
    if (!(f.watering_interval_days > 0)) {
      throw httpError("Sulama aralığı (watering_interval_days) 0'dan büyük bir tam sayı olmalıdır.", 400);
    }
  }
  if (isCreate || 'light_need' in f) {
    if (!LIGHT_NEEDS.includes(f.light_need)) {
      throw httpError(`Işık ihtiyacı (light_need) şunlardan biri olmalıdır: ${LIGHT_NEEDS.join(', ')}.`, 400);
    }
  }
  if (f.soil_type != null && !SOIL_TYPES.includes(f.soil_type)) {
    throw httpError(`Toprak tipi (soil_type) şunlardan biri olmalıdır: ${SOIL_TYPES.join(', ')}.`, 400);
  }
  if ('habitat' in f && !HABITATS.includes(f.habitat)) {
    throw httpError(`Ortam (habitat) şunlardan biri olmalıdır: ${HABITATS.join(', ')}.`, 400);
  }
}

const NUMERIC = ['watering_interval_days', 'min_temp_c'];

async function addSpecies(body) {
  const f = cleanFields(body, speciesRepository.SPECIES_COLUMNS, NUMERIC);
  if (f.habitat === null) delete f.habitat; // verilmezse veritabanı varsayılanı (indoor)
  validateSpecies(f, true);
  return speciesRepository.createSpecies(f);
}

async function updateSpecies(id, body) {
  const numericId = parseId(id, 'tür');
  const f = cleanFields(body, speciesRepository.SPECIES_COLUMNS, NUMERIC);
  if (f.habitat === null) delete f.habitat;
  validateSpecies(f, false);
  const updated = await speciesRepository.updateSpecies(numericId, f);
  if (!updated) throw httpError('Bitki türü bulunamadı.', 404);
  return updated;
}

// Yönetici, Perenual'dan gelen türü kontrol ettiğini işaretler
async function reviewSpecies(id) {
  const updated = await speciesRepository.markReviewed(parseId(id, 'tür'));
  if (!updated) throw httpError('Bitki türü bulunamadı.', 404);
  return updated;
}

async function getAllSpecies() {
  return speciesRepository.findAllSpecies();
}

async function getSpeciesById(id) {
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    const err = new Error('Geçersiz tür ID değeri.');
    err.statusCode = 400;
    throw err;
  }

  const speciesItem = await speciesRepository.findSpeciesById(numericId);
  if (!speciesItem) {
    const err = new Error('Bitki türü bulunamadı.');
    err.statusCode = 404;
    throw err;
  }

  return speciesItem;
}

module.exports = {
  reviewSpecies,
  getAllSpecies,
  getSpeciesById,
  addSpecies,
  updateSpecies,
};