// Plant.id v3 (hazır dış API) istemcisi.
//   Tanıma : POST {PLANT_ID_BASE_URL}/identification?details=common_names,taxonomy,synonyms
//   Sağlık : POST {PLANT_ID_BASE_URL}/health_assessment?details=common_names,classification,cause
//   Kimlik : "Api-Key" başlığı; görseller base64 metin olarak "images" dizisinde gönderilir.
//
// PLANT_ID_API_KEY tanımlı değilse SAHTE MOD çalışır: Plant.id'ye gidilmez, sabit örnek cevap döner.
// Böylece kota harcamadan geliştirme ve demo yapılabilir. Cevapta source: "mock" yazar.

const BASE_URL = (process.env.PLANT_ID_BASE_URL || 'https://plant.id/api/v3').replace(/\/+$/, '');
const TIMEOUT_MS = Number(process.env.PLANT_ID_TIMEOUT_MS || 20000);

class ExternalApiError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
  }
}

function isMockMode() {
  return !process.env.PLANT_ID_API_KEY || process.env.PLANT_ID_MOCK === 'true';
}

// Sahte mod örnek cevapları (Plant.id v3 cevap yapısıyla aynı alan adları)
const MOCK_IDENTIFICATION = {
  result: {
    is_plant: { binary: true, probability: 0.98 },
    classification: {
      suggestions: [
        { name: 'Monstera deliciosa', probability: 0.92, details: { taxonomy: { genus: 'Monstera', family: 'Araceae' } } },
        { name: 'Monstera adansonii', probability: 0.05, details: { taxonomy: { genus: 'Monstera', family: 'Araceae' } } },
      ],
    },
  },
};

const MOCK_HEALTH = {
  result: {
    is_healthy: { binary: false, probability: 0.12 },
    disease: {
      suggestions: [
        { name: 'Erysiphaceae', probability: 0.71 },
        { name: 'Cercospora', probability: 0.14 },
      ],
    },
  },
};

async function postJson(path, body) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Api-Key': process.env.PLANT_ID_API_KEY },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (error) {
    throw new ExternalApiError(
      error.name === 'AbortError' ? 'Plant.id zaman aşımına uğradı.' : 'Plant.id servisine ulaşılamıyor.',
      503
    );
  } finally {
    clearTimeout(timer);
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401) throw new ExternalApiError('Plant.id API anahtarı geçersiz.', 502);
    if (response.status === 429) throw new ExternalApiError('Plant.id kotası doldu.', 503);
    throw new ExternalApiError(`Plant.id hata döndürdü (HTTP ${response.status}).`, 502);
  }
  return data;
}

async function identify(imageBase64) {
  if (isMockMode()) return MOCK_IDENTIFICATION;
  return postJson('/identification?details=common_names,taxonomy,synonyms', { images: [imageBase64] });
}

async function assessHealth(imageBase64) {
  if (isMockMode()) return MOCK_HEALTH;
  return postJson('/health_assessment?details=common_names,classification,cause', { images: [imageBase64] });
}

module.exports = { identify, assessHealth, isMockMode, ExternalApiError };
