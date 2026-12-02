const locationRepository = require('../repositories/locationRepository');

function validateId(id) {
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    const err = new Error('Geçersiz konum ID değeri.');
    err.statusCode = 400;
    throw err;
  }
  return numericId;
}

async function getAllLocations() {
  return locationRepository.findAllLocations();
}

async function getLocationById(id) {
  const numericId = validateId(id);
  const location = await locationRepository.findLocationById(numericId);
  if (!location) {
    const err = new Error('Konum kaydı bulunamadı.');
    err.statusCode = 404;
    throw err;
  }
  return location;
}

async function addLocation(payload) {
  const userId = Number(payload.user_id);
  const name = typeof payload.name === 'string' ? payload.name.trim() : '';
  const locationType = typeof payload.location_type === 'string' ? payload.location_type.trim() : '';
  const city = typeof payload.city === 'string' ? payload.city.trim() : '';

  if (!Number.isInteger(userId) || userId <= 0) {
    const err = new Error('Geçerli bir user_id girilmelidir.');
    err.statusCode = 400;
    throw err;
  }

  if (!name) {
    const err = new Error('Konum adı (name) girilmelidir.');
    err.statusCode = 400;
    throw err;
  }

  if (!locationType) {
    const err = new Error('Konum tipi (location_type) girilmelidir.');
    err.statusCode = 400;
    throw err;
  }

  if (!city) {
    const err = new Error('Şehir bilgisi (city) girilmelidir.');
    err.statusCode = 400;
    throw err;
  }

  return locationRepository.createLocation({
    user_id: userId,
    name,
    location_type: locationType,
    city,
  });
}

module.exports = {
  getAllLocations,
  getLocationById,
  addLocation,
};