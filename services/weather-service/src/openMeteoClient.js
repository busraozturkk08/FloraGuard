// Open-Meteo (hazır dış API) istemcisi. Anahtar gerektirmez.
//   1) Geocoding API: şehir adı -> enlem/boylam
//   2) Forecast API : enlem/boylam -> anlık hava + 3 günlük tahmin
// Adresler .env ile değiştirilebilir (test sırasında sahte sunucuya yönlendirmek için).

const GEOCODING_URL =
  process.env.OPEN_METEO_GEOCODING_URL || 'https://geocoding-api.open-meteo.com/v1/search';
const FORECAST_URL =
  process.env.OPEN_METEO_FORECAST_URL || 'https://api.open-meteo.com/v1/forecast';
const TIMEOUT_MS = Number(process.env.OPEN_METEO_TIMEOUT_MS || 8000);

class ExternalApiError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
  }
}

async function getJson(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) {
      throw new ExternalApiError(`Open-Meteo hata döndürdü (HTTP ${response.status}).`, 502);
    }
    return await response.json();
  } catch (error) {
    if (error instanceof ExternalApiError) throw error;
    const message =
      error.name === 'AbortError'
        ? 'Open-Meteo zaman aşımına uğradı.'
        : 'Open-Meteo servisine ulaşılamıyor.';
    throw new ExternalApiError(message, 503);
  } finally {
    clearTimeout(timer);
  }
}

async function geocodeCity(city) {
  const params = new URLSearchParams({ name: city, count: '1', language: 'tr', format: 'json' });
  const data = await getJson(`${GEOCODING_URL}?${params}`);
  const first = Array.isArray(data.results) ? data.results[0] : null;
  if (!first) {
    throw new ExternalApiError(`"${city}" adında bir şehir bulunamadı.`, 404);
  }
  return { name: first.name, latitude: first.latitude, longitude: first.longitude };
}

async function fetchForecast(latitude, longitude) {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current: 'temperature_2m,relative_humidity_2m,precipitation',
    daily: 'temperature_2m_max,temperature_2m_min,precipitation_sum,relative_humidity_2m_mean',
    forecast_days: '3',
    timezone: 'auto',
  });
  return getJson(`${FORECAST_URL}?${params}`);
}

module.exports = { geocodeCity, fetchForecast, ExternalApiError };
