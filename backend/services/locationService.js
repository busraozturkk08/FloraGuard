const locationRepository = require('../repositories/locationRepository');

const VALID_LOCATION_TYPES = ['indoor', 'outdoor'];

function validateId(id) {
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    const err = new Error('Geçersiz konum ID değeri.');
    err.statusCode = 400;
    throw err;
  }
  return numericId;
}

function extractUserId(user) {
  const id = Number(user?.id ?? user?.userId ?? user?.sub);
  if (!Number.isInteger(id) || id <= 0) {
    const err = new Error('Kimlik doğrulama bilgisi geçersiz.');
    err.statusCode = 401;
    throw err;
  }
  return id;
}

async function getAllLocations(currentUser) {
  if (currentUser?.role === 'admin') {
    return locationRepository.findAllLocations();
  }
  return locationRepository.findLocationsByUserId(extractUserId(currentUser));
}

async function getLocationById(id, currentUser) {
  const numericId = validateId(id);
  const location = await locationRepository.findLocationById(numericId);
  if (!location) {
    const err = new Error('Konum kaydı bulunamadı.');
    err.statusCode = 404;
    throw err;
  }
  if (currentUser?.role !== 'admin' && Number(location.user_id) !== extractUserId(currentUser)) {
    const err = new Error('Bu konuma erişim yetkiniz bulunmuyor.');
    err.statusCode = 403;
    throw err;
  }
  return location;
}

async function addLocation(payload, currentUser = null) {
  const userId = Number(payload.user_id);
  const name = typeof payload.name === 'string' ? payload.name.trim() : '';
  const locationType = typeof payload.location_type === 'string' ? payload.location_type.trim() : '';
  const city = typeof payload.city === 'string' ? payload.city.trim() : '';

  if (!Number.isInteger(userId) || userId <= 0) {
    const err = new Error('Geçerli bir user_id girilmelidir.');
    err.statusCode = 400;
    throw err;
  }

  if (currentUser && currentUser.role !== 'admin') {
    const authUserId = extractUserId(currentUser);
    if (authUserId !== userId) {
      const err = new Error('Başka bir kullanıcı adına konum oluşturma yetkiniz bulunmuyor.');
      err.statusCode = 403;
      throw err;
    }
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

  if (!VALID_LOCATION_TYPES.includes(locationType)) {
    const err = new Error("Geçersiz konum tipi (location_type). 'indoor' veya 'outdoor' olmalıdır.");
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