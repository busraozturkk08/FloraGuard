// İş süreci (orkestrasyon): Günlük plan. Doküman 4.3, madde 1 ve H-02:
// "Bugün sulanacaklar listesi + hava durumu birleştirilir; yağmurlu günde balkon bitkileri ertelenir."
// Kural yalnızca burada durur; Ana Sayfa ve Sulama Takvimi bu sonucu gösterir.
const userPlantRepository = require('../repositories/userPlantRepository');
const weatherForecastService = require('./weatherForecastService');
const riskAlertService = require('./riskAlertService');

// Hava Servisi'ndeki yağmur uyarısıyla aynı eşik (weatherRules.js, RAIN_THRESHOLD_MM)
const RAIN_THRESHOLD_MM = 1;

function isOutdoorPlant(plant) {
  const locationType = String(plant.location_type || '').toLowerCase();
  const habitat = String(plant.habitat || '').toLowerCase();
  return locationType === 'outdoor' || habitat === 'outdoor';
}

async function getWeatherForCity(city, cache) {
  if (!city) return null;
  const key = city.trim().toLowerCase();
  if (cache.has(key)) {
    return cache.get(key);
  }
  try {
    const { current, daily } = await weatherForecastService.getForecast(city);
    const weather = {
      temperature_c: current.temperature_c,
      humidity: current.humidity,
      rain_mm: daily[0]?.rain_mm ?? 0, // bugünün toplam yağışı
    };
    cache.set(key, weather);
    return weather;
  } catch {
    // H-05: hava servisi cevap vermezse normal sulama takvimi geçerli kalır
    cache.set(key, null);
    return null;
  }
}

async function getUserAlerts(userId, currentUser) {
  try {
    const effectiveUser = currentUser || { id: userId, role: 'user' };
    const [allAlerts, ownedPlantIdsList, plantsForUser] = await Promise.all([
      riskAlertService.getAllAlerts(effectiveUser),
      userPlantRepository.findUserPlantIdsByUserId(userId),
      userPlantRepository.findPlantsNeedingWater(userId),
    ]);

    const ownedPlantIds = new Set(ownedPlantIdsList.map((id) => Number(id)));
    const dueIds = new Set(plantsForUser.map((p) => Number(p.user_plant_id)));

    return allAlerts.filter((alert) => {
      const alertPlantId = Number(alert.user_plant_id);
      return dueIds.has(alertPlantId) || ownedPlantIds.has(alertPlantId);
    });
  } catch {
    return [];
  }
}

async function buildDailyWateringPlan(userId, currentUser = null) {
  const numericUserId = Number(userId);
  if (!Number.isInteger(numericUserId) || numericUserId <= 0) {
    const err = new Error('Geçerli bir kullanıcı ID değeri gereklidir.');
    err.statusCode = 400;
    throw err;
  }

  const [plantsDue, riskAlerts] = await Promise.all([
    userPlantRepository.findPlantsNeedingWater(numericUserId),
    getUserAlerts(numericUserId, currentUser),
  ]);

  const weatherCache = new Map();
  const wateringTasks = [];
  const postponedTasks = [];

  for (const plant of plantsDue) {
    const weather = await getWeatherForCity(plant.city, weatherCache);
    const rainMm = Number(weather?.rain_mm ?? 0);
    const hasRain = rainMm >= RAIN_THRESHOLD_MM;
    const outdoor = isOutdoorPlant(plant);

    const baseItem = {
      user_plant_id: plant.user_plant_id,
      nickname: plant.nickname,
      species_name: plant.species_name,
      location_name: plant.location_name,
      location_type: plant.location_type,
      city: plant.city,
      watering_interval_days: plant.watering_interval_days,
      next_watering: plant.next_watering,
      weather: weather
        ? {
            temperature_c: Number(weather.temperature_c),
            humidity: weather.humidity,
            rain_mm: rainMm,
          }
        : null,
    };

    if (hasRain && outdoor) {
      postponedTasks.push({
        ...baseItem,
        action: 'postponed_due_to_rain',
        reason: `${plant.city} için yağış bekleniyor (${rainMm} mm); dış mekân sulaması ertelendi.`,
      });
    } else {
      wateringTasks.push({
        ...baseItem,
        action: 'water_today',
        reason: 'Sulama zamanı geldi.',
      });
    }
  }

  return {
    date: new Date().toISOString().slice(0, 10),
    userId: numericUserId,
    wateringTasks,
    postponedTasks,
    riskAlerts,
  };
}

module.exports = {
  buildDailyWateringPlan,
};