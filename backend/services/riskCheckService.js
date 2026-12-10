// İş süreci (orkestrasyon): Hava x hastalık riski
// Doküman 4.3, madde 3: "Bitkinin türü bulunur, yatkın hastalıkları alınır, hava tahmini
// hastalığın tetikleyici koşullarıyla karşılaştırılır, uyan varsa uyarı üretilir."
//
// Akış: Gateway -> Hava Servisi (REST, 3 günlük tahmin)
//               -> Risk Servisi (gRPC, her gün için ayrı çağrı)
const riskGrpcClient = require('./clients/riskGrpcClient');
const weatherServiceClient = require('./clients/weatherServiceClient');
const { httpError, parsePositiveId, getOwnedPlant } = require('./plantAccess');

function parseNumber(value, fieldName) {
  const n = Number(value);
  if (value === undefined || value === null || value === '' || !Number.isFinite(n)) {
    throw httpError(`Geçerli bir ${fieldName} girilmelidir.`, 400);
  }
  return n;
}

function summarize(grpcResponse) {
  return {
    risky_count: grpcResponse.risky_count,
    risks: (grpcResponse.risks || []).map((r) => ({
      disease_id: r.disease_id,
      disease_name: r.disease_name,
      is_risky: r.is_risky,
      condition: r.condition,
      message: r.message || null,
    })),
  };
}

// Tür + verilen hava değerleri için doğrudan kontrol
async function checkSpecies(speciesId, temperatureC, humidity) {
  const response = await riskGrpcClient.checkSpeciesRisk({
    species_id: parsePositiveId(speciesId, 'tür ID'),
    temperature_c: parseNumber(temperatureC, 'sıcaklık (temperature_c)'),
    humidity: parseNumber(humidity, 'nem (humidity)'),
  });
  return {
    species_id: response.species_id,
    species_name: response.species_name,
    temperature_c: response.temperature_c,
    humidity: response.humidity,
    ...summarize(response),
  };
}

// Kullanıcının bitkisi için bugün + 3 günlük tahmine göre risk
async function checkPlantForecast(userPlantId, currentUser) {
  const id = parsePositiveId(userPlantId, 'bitki ID');
  const plant = await getOwnedPlant(id, currentUser);
  const forecast = await weatherServiceClient.getForecast(plant.city);

  // Kontrol edilecek hava koşulları: şu an + her gün (ortalama sıcaklık, ortalama nem)
  const checks = [
    {
      label: 'şu an',
      date: forecast.current.time,
      temperature_c: forecast.current.temperature_c,
      humidity: forecast.current.humidity,
    },
    ...forecast.daily.map((day) => ({
      label: 'tahmin',
      date: day.date,
      temperature_c: Math.round(((day.temp_min_c + day.temp_max_c) / 2) * 10) / 10,
      humidity: day.humidity_mean ?? forecast.current.humidity,
    })),
  ];

  const results = await Promise.all(
    checks.map((c) =>
      riskGrpcClient.checkPlantRisk({
        user_plant_id: id,
        temperature_c: c.temperature_c,
        humidity: c.humidity,
      })
    )
  );

  const days = checks.map((c, i) => ({ ...c, ...summarize(results[i]) }));

  return {
    user_plant_id: id,
    nickname: plant.nickname,
    city: plant.city,
    location_type: plant.location_type,
    note:
      plant.location_type === 'indoor'
        ? 'İç mekân bitkisi: dış hava etkisi sınırlıdır, sonuçlar bilgi amaçlıdır.'
        : null,
    disclaimer: 'Risk eşikleri genel tarım bilgisine dayalı yaklaşık değerlerdir.',
    days,
  };
}

module.exports = { checkSpecies, checkPlantForecast };
