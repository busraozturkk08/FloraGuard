// Perenual cevabını species tablosunun alanlarına çevirir. Dış modüle bağlı değildir, tek başına test edilir.
// Dönüşümler yaklaşıktır: Perenual kelimelerle ("Average", "part shade") anlatır, tablomuz sayı ve kategori ister.

// Sulama aralığı verilmemişse kelimeden tahmin edilen gün sayısı
const WATERING_DAYS = { frequent: 3, average: 7, minimum: 14, none: 30 };
const DAYS_PER_UNIT = { day: 1, days: 1, week: 7, weeks: 7, month: 30, months: 30 };

const text = (v) => (typeof v === 'string' ? v.trim() : '');
const list = (v) => (Array.isArray(v) ? v : [v]).map((x) => text(x).toLowerCase()).filter(Boolean);
const firstName = (v) => text(Array.isArray(v) ? v[0] : v);

// "5-7" gün -> 6 ; bilgi yoksa kelimeye bakar ; o da yoksa null
function wateringDays(raw) {
  const bench = raw.watering_general_benchmark || {};
  const perUnit = DAYS_PER_UNIT[text(bench.unit).toLowerCase()];
  const numbers = (String(bench.value ?? '').match(/\d+(\.\d+)?/g) || []).map(Number);
  if (perUnit && numbers.length) {
    const average = numbers.reduce((a, b) => a + b, 0) / numbers.length;
    return Math.max(1, Math.round(average * perUnit));
  }
  return WATERING_DAYS[text(raw.watering).toLowerCase()] ?? null;
}

function lightNeed(raw) {
  const values = list(raw.sunlight);
  if (values.some((v) => /full[ _]sun/.test(v))) return 'high';
  if (values.some((v) => /part|filtered|sun/.test(v))) return 'medium';
  if (values.some((v) => /shade/.test(v))) return 'low';
  return null;
}

function soilType(raw) {
  const all = list(raw.soil).join(' ');
  if (/orchid/.test(all)) return 'orchid_bark';
  if (/well[- ]?drained/.test(all)) return 'well_drained';
  if (/sand/.test(all)) return 'sandy';
  if (/peat/.test(all)) return 'peaty';
  if (/loam/.test(all)) return 'loamy';
  return '';
}

// ABD dayanıklılık bölgesi (USDA zone) -> o bölgenin en düşük sıcaklığı (°C). Bölge 1 = -60°F, her bölge +10°F.
function minTempC(raw) {
  const zone = parseInt(raw.hardiness?.min, 10);
  if (!(zone >= 1 && zone <= 13)) return undefined;
  return Math.round(((-60 + 10 * (zone - 1) - 32) * 5) / 9);
}

// Ücretsiz planda kapalı resimlerin yerine Perenual "upgrade_access.jpg" gönderir; o resim sayılmaz.
function imageFields(raw) {
  const image = raw.default_image || {};
  const url = text(image.regular_url) || text(image.original_url);
  if (!url || /upgrade_access/i.test(url)) return { image_url: '', image_license: '', image_license_url: '' };
  return { image_url: url, image_license: text(image.license_name), image_license_url: text(image.license_url) };
}

function toSummary(raw) {
  return {
    external_id: raw.id,
    common_name: text(raw.common_name).replace(/[*\s]+$/, '') || // Perenual bazı adların sonuna * koyuyor
      firstName(raw.scientific_name),
    scientific_name: firstName(raw.scientific_name),
  };
}

// Sulama ya da ışık bilgisi yoksa (ücretsiz planda kapalı türler) null döner: değer uydurulmaz.
function toSpeciesInfo(raw, source) {
  const days = wateringDays(raw);
  const light = lightNeed(raw);
  const summary = toSummary(raw);
  if (!days || !light || !summary.scientific_name) return null;

  const info = {
    ...summary,
    watering_interval_days: days,
    light_need: light,
    soil_type: soilType(raw),
    habitat: raw.indoor === true || raw.indoor === 1 ? 'both' : 'outdoor',
    care_notes:
      source === 'mock'
        ? 'Örnek (demo) veridir, gerçek bakım bilgisi değildir.'
        : "Perenual'dan otomatik alındı; sulama aralığı ve ışık yaklaşık değerlerdir.",
    source,
    ...imageFields(raw),
  };
  const minTemp = minTempC(raw);
  if (minTemp !== undefined) info.min_temp_c = minTemp;
  return info;
}

module.exports = { imageFields, toSummary, toSpeciesInfo, wateringDays, lightNeed, soilType, minTempC };
