const weatherSnapshotRepository = require('../repositories/weatherSnapshotRepository');

async function getAllSnapshots() {
  return weatherSnapshotRepository.findAllSnapshots();
}

async function getAllLatestSnapshots() {
  return weatherSnapshotRepository.findAllLatestSnapshots();
}

async function getLatestSnapshotByCity(city) {
  const cleanCity = typeof city === 'string' ? city.trim() : '';
  if (!cleanCity) {
    const err = new Error('Şehir bilgisi (city) sorgu parametresi olarak gereklidir.');
    err.statusCode = 400;
    throw err;
  }

  const snapshot = await weatherSnapshotRepository.findLatestSnapshotByCity(cleanCity);
  if (!snapshot) {
    const err = new Error('Bu şehir için hava durumu kaydı bulunamadı.');
    err.statusCode = 404;
    throw err;
  }

  return snapshot;
}

async function addSnapshot(payload) {
  const city = typeof payload.city === 'string' ? payload.city.trim() : '';
  const temperatureC = Number(payload.temperature_c);
  const humidity = Number(payload.humidity);
  const rainMm = payload.rain_mm !== undefined && payload.rain_mm !== null ? Number(payload.rain_mm) : 0;

  if (!city) {
    const err = new Error('Şehir adı (city) girilmelidir.');
    err.statusCode = 400;
    throw err;
  }

  if (!Number.isFinite(temperatureC)) {
    const err = new Error('Geçerli bir sıcaklık değeri (temperature_c) girilmelidir.');
    err.statusCode = 400;
    throw err;
  }

  if (!Number.isInteger(humidity) || humidity < 0 || humidity > 100) {
    const err = new Error('Geçerli bir nem değeri (humidity, 0-100 arası tam sayı) girilmelidir.');
    err.statusCode = 400;
    throw err;
  }

  if (!Number.isFinite(rainMm) || rainMm < 0) {
    const err = new Error('Geçerli bir yağış miktarı (rain_mm) girilmelidir.');
    err.statusCode = 400;
    throw err;
  }

  return weatherSnapshotRepository.createSnapshot({
    city,
    temperature_c: temperatureC,
    humidity,
    rain_mm: rainMm,
    fetched_at: payload.fetched_at,
  });
}

module.exports = {
  getAllSnapshots,
  getAllLatestSnapshots,
  getLatestSnapshotByCity,
  addSnapshot,
};