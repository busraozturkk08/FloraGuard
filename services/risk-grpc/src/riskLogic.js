// Risk Servisi iş mantığı (veritabanından bağımsız, tek başına test edilebilir).
// "Risk var mı?" kararını veritabanındaki fn_disease_risk fonksiyonu verir (tek doğru kaynak).
// Bu dosya sadece kullanıcıya gösterilecek koşul metnini ve öneriyi hazırlar (R-03, R-04).

function rangeText(min, max, unit) {
  if (min === null && max === null) return null;
  if (min === null) return `${max}${unit} ve altı`;
  if (max === null) return `${min}${unit} ve üstü`;
  return `${min}-${max}${unit}`;
}

// Örn. "nem %85-100, sıcaklık 10-24°C"
function conditionText(row) {
  const parts = [];
  const hum = rangeText(row.risk_min_humidity, row.risk_max_humidity, '');
  if (hum) parts.push(`nem %${hum}`);
  const temp = rangeText(row.risk_min_temp_c, row.risk_max_temp_c, '°C');
  if (temp) parts.push(`sıcaklık ${temp}`);
  return parts.length ? parts.join(', ') : 'tanımlı hava koşulu yok';
}

// Hastalığın sevdiği neme göre basit koruyucu öneri
function preventionAdvice(row) {
  const minHum = row.risk_min_humidity;
  const maxHum = row.risk_max_humidity;
  if (minHum !== null && minHum >= 70) {
    return 'Yaprakları ıslatmayın, sulamayı sabah yapın ve hava akışını artırın.';
  }
  if (maxHum !== null && maxHum <= 50) {
    return 'Ortam nemini artırın ve yaprak altlarını kontrol edin.';
  }
  return 'Yaprakları düzenli kontrol edin, belirti görürseniz teşhis ekranını kullanın.';
}

function formatNumber(n) {
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

// subject: { user_plant_id, nickname, species_id, species_name }
// rows   : v_species_diseases satırları + is_risky
function buildRiskResponse(subject, rows, temperatureC, humidity) {
  const name = subject.nickname || subject.species_name;
  const risks = rows.map((row) => {
    const isRisky = row.is_risky === true;
    return {
      disease_id: Number(row.disease_id),
      disease_name: row.disease_name,
      is_risky: isRisky,
      condition: conditionText(row),
      message: isRisky
        ? `${name}: nem %${formatNumber(humidity)} ve sıcaklık ${formatNumber(temperatureC)}°C, ${row.disease_name} riski var. ${preventionAdvice(row)}`
        : '',
    };
  });

  return {
    species_id: Number(subject.species_id),
    species_name: subject.species_name,
    user_plant_id: subject.user_plant_id ? Number(subject.user_plant_id) : 0,
    plant_nickname: subject.nickname || '',
    temperature_c: temperatureC,
    humidity,
    risky_count: risks.filter((r) => r.is_risky).length,
    risks,
  };
}

// İstek doğrulama: hata varsa mesaj döner, yoksa null
function validateWeather(temperatureC, humidity) {
  if (!Number.isFinite(temperatureC) || temperatureC < -60 || temperatureC > 60) {
    return 'Sıcaklık (temperature_c) -60 ile 60 arasında olmalıdır.';
  }
  if (!Number.isFinite(humidity) || humidity < 0 || humidity > 100) {
    return 'Nem (humidity) 0 ile 100 arasında olmalıdır.';
  }
  return null;
}

module.exports = { conditionText, preventionAdvice, buildRiskResponse, validateWeather };
