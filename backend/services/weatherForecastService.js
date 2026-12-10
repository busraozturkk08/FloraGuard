// İş süreci: Hava Servisi'nden veri alma ve kaydetme
//   getForecast      : H-01 anlık + 3 günlük tahmin ve uyarılar (kaydetmez)
//   refreshCity      : Anlık değeri weather_snapshots tablosuna yazar.
//   refreshAllCities : Kullanıcıların kayıtlı tüm şehirleri için refreshCity.
//
// Kayıt sonrası veritabanındaki trigger (trg_weather_snapshots_after_insert) risk_alerts ve
// reminders kayıtlarını kendisi üretir; bu yüzden burada ayrıca uyarı üretilmez.
// DİKKAT: Trigger konumları şehir adının birebir eşitliğiyle bulur (l.city = w.city).
// Bu yüzden toplu yenilemede şehir adları locations tablosundaki yazımıyla kullanılır.
const weatherServiceClient = require('./clients/weatherServiceClient');
const weatherSnapshotRepository = require('../repositories/weatherSnapshotRepository');
const plantContextRepository = require('../repositories/plantContextRepository');
const { httpError } = require('./plantAccess');

function cleanCity(city) {
  const value = typeof city === 'string' ? city.trim() : '';
  if (!value) {
    throw httpError('Şehir bilgisi (city) gereklidir.', 400);
  }
  return value;
}

async function getForecast(city) {
  return weatherServiceClient.getForecast(cleanCity(city));
}

async function refreshCity(city) {
  const cityName = cleanCity(city);
  const forecast = await weatherServiceClient.getForecast(cityName);
  const { current } = forecast;

  if (current.temperature_c === null || current.humidity === null) {
    throw httpError('Hava servisi eksik veri döndürdü, kayıt yapılmadı.', 502);
  }

  const snapshot = await weatherSnapshotRepository.createSnapshot({
    city: cityName,
    temperature_c: current.temperature_c,
    humidity: current.humidity,
    rain_mm: current.rain_mm || 0,
  });

  return { snapshot, warnings: forecast.warnings };
}

// Bir şehir başarısız olsa bile diğerleri devam eder (H-05)
async function refreshAllCities() {
  const cities = await plantContextRepository.findDistinctCities();
  const results = [];
  for (const city of cities) {
    try {
      const { snapshot } = await refreshCity(city);
      results.push({ city, success: true, snapshot_id: snapshot.id });
    } catch (error) {
      results.push({ city, success: false, message: error.message });
    }
  }
  return results;
}

// WEATHER_REFRESH_INTERVAL_MIN tanımlıysa Gateway açıkken hava verisi düzenli yenilenir.
function startAutoRefresh() {
  const minutes = Number(process.env.WEATHER_REFRESH_INTERVAL_MIN);
  if (!Number.isFinite(minutes) || minutes <= 0) return;

  const run = async () => {
    try {
      const results = await refreshAllCities();
      const ok = results.filter((r) => r.success).length;
      console.log(`[hava] ${ok}/${results.length} şehir güncellendi`);
    } catch (error) {
      console.error('[hava] Otomatik yenileme başarısız:', error.message);
    }
  };

  setInterval(run, minutes * 60 * 1000).unref();
  console.log(`[hava] Otomatik yenileme her ${minutes} dakikada bir çalışacak`);
}

module.exports = { getForecast, refreshCity, refreshAllCities, startAutoRefresh };
