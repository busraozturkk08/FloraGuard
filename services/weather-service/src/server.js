// FloraGuard - Hava Servisi (Open-Meteo sarmalayıcı, REST)
// Servis kataloğu: "Hava Servisi | Dış API sarmalayıcı | Konuma göre tahmin getir | Open-Meteo"
// Gereksinimler: H-01 (anlık + 3 günlük), H-02/H-03/H-04 (uyarılar), H-05 (servis çökerse anlaşılır hata)
//
// Uçlar:
//   GET /health
//   GET /forecast?city=İzmir
//
// Bu servis veritabanına yazmaz. Kaydetme işini Gateway yapar (mimari kural 6).
// Harici paket kullanmaz; Node 18+ içindeki http ve fetch yeterli.

const http = require('http');
const TtlCache = require('./cache');
const { geocodeCity, fetchForecast } = require('./openMeteoClient');
const { mapForecast, buildWarnings } = require('./weatherRules');

const PORT = Number(process.env.WEATHER_SERVICE_PORT || 4001);
const FORECAST_TTL_MS = Number(process.env.WEATHER_CACHE_TTL_MS || 30 * 60 * 1000); // 30 dk
const GEOCODE_TTL_MS = 24 * 60 * 60 * 1000; // şehir koordinatları neredeyse hiç değişmez

const forecastCache = new TtlCache(FORECAST_TTL_MS);
const geocodeCache = new TtlCache(GEOCODE_TTL_MS);

function cacheKey(city) {
  return city.trim().toLocaleLowerCase('tr-TR');
}

async function getForecastForCity(city) {
  const key = cacheKey(city);

  const cached = forecastCache.get(key);
  if (cached) {
    return { ...cached, cached: true };
  }

  let location = geocodeCache.get(key);
  if (!location) {
    location = await geocodeCity(city);
    geocodeCache.set(key, location);
  }

  const raw = await fetchForecast(location.latitude, location.longitude);
  const mapped = mapForecast(raw);

  const result = {
    city: location.name,
    latitude: location.latitude,
    longitude: location.longitude,
    current: mapped.current,
    daily: mapped.daily,
    warnings: buildWarnings(mapped.daily),
    source: 'open-meteo',
    fetched_at: new Date().toISOString(),
  };

  forecastCache.set(key, result);
  return { ...result, cached: false };
}

function sendJson(res, statusCode, body) {
  res.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);

  if (req.method === 'GET' && url.pathname === '/health') {
    return sendJson(res, 200, { status: 'ok', service: 'weather-service' });
  }

  if (req.method === 'GET' && url.pathname === '/forecast') {
    const city = (url.searchParams.get('city') || '').trim();
    if (!city) {
      return sendJson(res, 400, { success: false, message: 'Şehir bilgisi (city) gereklidir.' });
    }
    try {
      const data = await getForecastForCity(city);
      return sendJson(res, 200, { success: true, data });
    } catch (error) {
      console.error('[weather-service]', error.message);
      return sendJson(res, error.statusCode || 500, {
        success: false,
        message: error.statusCode ? error.message : 'Hava servisi iç hatası.',
      });
    }
  }

  return sendJson(res, 404, { success: false, message: 'Uç bulunamadı.' });
});

if (require.main === module) {
  server.listen(PORT, () => {
    console.log(`Hava Servisi http://localhost:${PORT} adresinde çalışıyor`);
  });
}

module.exports = { server, getForecastForCity };
