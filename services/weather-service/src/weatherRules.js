// Open-Meteo cevabını FloraGuard formatına çevirir ve hava uyarılarını üretir.
// Bu dosya hiçbir dış modüle bağlı değildir; bu yüzden tek başına test edilebilir.
//
// Uyarı eşikleri (gereksinim dokümanındaki örneklerle ve veritabanı trigger'ıyla uyumlu):
//   H-02 yağmur  : günlük yağış >= 1 mm  -> dış mekân bitkilerinde sulamayı ertele
//   H-03 don     : en düşük sıcaklık < 3 °C
//   H-04 sıcak   : en yüksek sıcaklık >= 30 °C (sp_generate_risk_alerts da 30 °C kullanıyor)
// Eşikler yaklaşıktır, bilimsel kesinlik iddia etmez (doküman bölüm 10, madde 4).

const RAIN_THRESHOLD_MM = 1;
const FROST_THRESHOLD_C = 3;
const HEAT_THRESHOLD_C = 30;

function round1(value) {
  return value === null || value === undefined || Number.isNaN(Number(value))
    ? null
    : Math.round(Number(value) * 10) / 10;
}

function pick(array, index) {
  return Array.isArray(array) && index < array.length ? array[index] : null;
}

// Open-Meteo forecast cevabı -> { current, daily[] }
function mapForecast(raw) {
  const current = raw && raw.current ? raw.current : {};
  const daily = raw && raw.daily ? raw.daily : {};
  const days = Array.isArray(daily.time) ? daily.time : [];

  return {
    current: {
      time: current.time || null,
      temperature_c: round1(current.temperature_2m),
      humidity: current.relative_humidity_2m === undefined ? null : Math.round(current.relative_humidity_2m),
      rain_mm: round1(current.precipitation) ?? 0,
    },
    daily: days.map((date, i) => {
      const humidity = pick(daily.relative_humidity_2m_mean, i);
      return {
        date,
        temp_min_c: round1(pick(daily.temperature_2m_min, i)),
        temp_max_c: round1(pick(daily.temperature_2m_max, i)),
        rain_mm: round1(pick(daily.precipitation_sum, i)) ?? 0,
        humidity_mean: humidity === null ? null : Math.round(humidity),
      };
    }),
  };
}

// Günlük tahminlerden kullanıcıya gösterilecek uyarıları üretir.
function buildWarnings(daily) {
  const warnings = [];
  for (const day of daily) {
    if (day.rain_mm !== null && day.rain_mm >= RAIN_THRESHOLD_MM) {
      warnings.push({
        type: 'rain',
        date: day.date,
        message: `${day.date}: ${day.rain_mm} mm yağış bekleniyor. Balkon ve bahçe bitkilerinin sulamasını erteleyin.`,
      });
    }
    if (day.temp_min_c !== null && day.temp_min_c < FROST_THRESHOLD_C) {
      warnings.push({
        type: 'frost',
        date: day.date,
        message: `${day.date}: sıcaklık ${day.temp_min_c}°C'ye düşecek. Don riski var, hassas bitkileri içeri alın.`,
      });
    }
    if (day.temp_max_c !== null && day.temp_max_c >= HEAT_THRESHOLD_C) {
      warnings.push({
        type: 'heat',
        date: day.date,
        message: `${day.date}: sıcaklık ${day.temp_max_c}°C'ye çıkacak. Dış mekân bitkilerine ekstra sulama gerekebilir.`,
      });
    }
  }
  return warnings;
}

module.exports = {
  mapForecast,
  buildWarnings,
  RAIN_THRESHOLD_MM,
  FROST_THRESHOLD_C,
  HEAT_THRESHOLD_C,
};
