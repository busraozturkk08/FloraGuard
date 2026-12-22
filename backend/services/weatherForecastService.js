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
async function refreshCities(cities) {
  const results = [];
  for (const city of cities) {
    try {
      const { snapshot } = await refreshCity(city);
      results.push({ city, success: true, snapshot_id: snapshot.id });
    } catch (error) {
      results.push({ city, success: false, status: error.statusCode || 500, message: error.message });
    }
  }
  return results;
}

async function refreshAllCities() {
  return refreshCities(await plantContextRepository.findDistinctCities());
}

const DEFAULT_REFRESH_MIN = 60;
const STARTUP_ATTEMPTS = 6;
const STARTUP_RETRY_MS = 5000;

// WEATHER_REFRESH_INTERVAL_MIN: boşsa 60 dakika, 0 ise otomatik yenileme kapalı.
function refreshIntervalMinutes() {
  const raw = (process.env.WEATHER_REFRESH_INTERVAL_MIN || '').trim();
  if (!raw) return DEFAULT_REFRESH_MIN;
  const minutes = Number(raw);
  return Number.isFinite(minutes) && minutes > 0 ? minutes : 0;
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms).unref());

// Açılışta bir kez çalışır. "npm run dev" tüm servisleri aynı anda başlattığı için Hava Servisi
// Gateway'den geç açılabilir; yalnızca başarısız şehirler kısa aralıklarla yeniden denenir.
// 404 (böyle bir şehir yok) tekrar denense de düzelmez, denenmez.
async function refreshOnStartup() {
  let pending = null; // null: şehir listesi henüz okunamadı
  let saved = 0;
  for (let attempt = 1; attempt <= STARTUP_ATTEMPTS; attempt += 1) {
    try {
      if (!pending) pending = await plantContextRepository.findDistinctCities();
      const results = await refreshCities(pending);
      saved += results.filter((r) => r.success).length;
      results
        .filter((r) => r.status === 404)
        .forEach((r) => console.warn(`[hava] ${r.city}: ${r.message}`));
      pending = results.filter((r) => !r.success && r.status !== 404).map((r) => r.city);
      if (!pending.length) break;
    } catch (error) {
      console.error('[hava] Şehir listesi okunamadı:', error.message);
    }
    if (attempt < STARTUP_ATTEMPTS) await wait(STARTUP_RETRY_MS);
  }
  console.log(`[hava] Açılışta ${saved} şehrin hava verisi kaydedildi`);
  if (pending?.length) {
    console.error(`[hava] Alınamadı: ${pending.join(', ')}. Sonraki yenilemede tekrar denenecek.`);
  }
}

// Gateway açılınca bir kez, sonra düzenli aralıkla tüm şehirlerin havasını kaydeder.
function startAutoRefresh() {
  const minutes = refreshIntervalMinutes();
  if (!minutes) {
    console.log('[hava] Otomatik yenileme kapalı');
    return;
  }

  const run = async () => {
    try {
      const results = await refreshAllCities();
      const ok = results.filter((r) => r.success).length;
      console.log(`[hava] ${ok}/${results.length} şehir güncellendi`);
    } catch (error) {
      console.error('[hava] Otomatik yenileme başarısız:', error.message);
    }
  };

  refreshOnStartup();
  setInterval(run, minutes * 60 * 1000).unref();
  console.log(`[hava] Otomatik yenileme her ${minutes} dakikada bir çalışacak`);
}

module.exports = { getForecast, refreshCity, refreshAllCities, startAutoRefresh };
