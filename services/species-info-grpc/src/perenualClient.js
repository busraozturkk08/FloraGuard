// Perenual v2 (hazır dış API) istemcisi.
//   Arama  : GET {PERENUAL_BASE_URL}/species-list?key=...&q=...
//   Ayrıntı: GET {PERENUAL_BASE_URL}/species/details/{id}?key=...
//
// PERENUAL_API_KEY tanımlı değilse SAHTE MOD çalışır: Perenual'a gidilmez, aşağıdaki örnek türler
// kullanılır. Cevapta source: "mock" yazar.

const TIMEOUT_MS = Number(process.env.PERENUAL_TIMEOUT_MS || 10000);

class ExternalApiError extends Error {
  // kind: 'unavailable' (ulaşılamıyor, kota) | 'not_found' | 'failed' (anahtar vb.)
  constructor(message, kind) {
    super(message);
    this.kind = kind;
  }
}

function isMockMode() {
  return !process.env.PERENUAL_API_KEY || process.env.PERENUAL_MOCK === 'true';
}

// Perenual cevabıyla aynı alan adları; değerler elle yazılmış örnektir.
const MOCK_SPECIES = [
  {
    id: 900001, common_name: 'Japanese Maple', scientific_name: ['Acer palmatum'], watering: 'Average',
    watering_general_benchmark: { value: '7-10', unit: 'days' }, sunlight: ['part shade'],
    soil: ['Well-drained'], indoor: false, hardiness: { min: '5', max: '8' },
  },
  {
    id: 900002, common_name: 'Bird of Paradise', scientific_name: ['Strelitzia reginae'], watering: 'Average',
    watering_general_benchmark: { value: '7-10', unit: 'days' }, sunlight: ['full sun', 'part shade'],
    soil: ['Loam'], indoor: true, hardiness: { min: '10', max: '12' },
  },
];

async function getJson(path, params) {
  const base = (process.env.PERENUAL_BASE_URL || 'https://perenual.com/api/v2').replace(/\/+$/, '');
  const url = `${base}${path}?${new URLSearchParams({ key: process.env.PERENUAL_API_KEY, ...params })}`;
  let response;
  try {
    response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch (error) {
    // Adres API anahtarını içerir; bu yüzden hata mesajına ya da loga yazılmaz.
    const timedOut = error.name === 'TimeoutError';
    throw new ExternalApiError(timedOut ? 'Perenual zaman aşımına uğradı.' : "Perenual'a ulaşılamıyor.", 'unavailable');
  }
  if (response.status === 404) throw new ExternalApiError("Bu tür Perenual'da bulunamadı.", 'not_found');
  if (response.status === 429) throw new ExternalApiError('Perenual günlük kotası doldu.', 'unavailable');
  if (response.status === 401 || response.status === 403) {
    throw new ExternalApiError('Perenual isteği reddetti (API anahtarını kontrol edin).', 'failed');
  }
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) {
    throw new ExternalApiError(`Perenual hata döndürdü (HTTP ${response.status}).`, 'unavailable');
  }
  return data;
}

async function search(query) {
  if (isMockMode()) {
    const q = query.toLowerCase();
    return MOCK_SPECIES.filter((s) => `${s.common_name} ${s.scientific_name[0]}`.toLowerCase().includes(q));
  }
  const body = await getJson('/species-list', { q: query });
  return Array.isArray(body.data) ? body.data : [];
}

async function details(id) {
  if (isMockMode()) {
    const found = MOCK_SPECIES.find((s) => s.id === id);
    if (!found) throw new ExternalApiError('Bu tür örnek veride bulunamadı.', 'not_found');
    return found;
  }
  return getJson(`/species/details/${id}`, {});
}

module.exports = { search, details, isMockMode, ExternalApiError };
