// Gateway -> Hava Servisi (REST) istemcisi
const WEATHER_SERVICE_URL = (process.env.WEATHER_SERVICE_URL || 'http://localhost:4001').replace(/\/+$/, '');
const TIMEOUT_MS = Number(process.env.WEATHER_SERVICE_TIMEOUT_MS || 10000);

function httpError(message, statusCode) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

async function getForecast(city) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let response;
  try {
    response = await fetch(`${WEATHER_SERVICE_URL}/forecast?city=${encodeURIComponent(city)}`, {
      signal: controller.signal,
    });
  } catch (error) {
    throw httpError('Hava servisine şu an ulaşılamıyor. Sulama takvimi normal şekilde devam ediyor.', 503);
  } finally {
    clearTimeout(timer);
  }

  const body = await response.json().catch(() => ({}));
  if (!response.ok || !body.success) {
    // 404 (şehir yok) ve 400 olduğu gibi iletilir; diğerleri 503 olarak gösterilir (H-05)
    const status = response.status === 404 || response.status === 400 ? response.status : 503;
    throw httpError(body.message || 'Hava bilgisi alınamadı.', status);
  }
  return body.data;
}

module.exports = { getForecast };
