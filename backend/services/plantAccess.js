// Ortak yetki yardımcıları: "Bu bitki bu kullanıcının mı?" (B-08, güvenlik gereksinimi)
const plantContextRepository = require('../repositories/plantContextRepository');

function httpError(message, statusCode) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

function parsePositiveId(value, fieldName) {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw httpError(`Geçerli bir ${fieldName} girilmelidir.`, 400);
  }
  return id;
}

function extractUserId(user) {
  const id = Number(user?.id ?? user?.userId ?? user?.sub);
  if (!Number.isInteger(id) || id <= 0) {
    throw httpError('Kimlik doğrulama bilgisi geçersiz.', 401);
  }
  return id;
}

// Bitkiyi bulur, kullanıcı admin değilse sahipliğini kontrol eder, bitki bilgisini döner.
async function getOwnedPlant(userPlantId, currentUser) {
  const plant = await plantContextRepository.findPlantContext(userPlantId);
  if (!plant) {
    throw httpError('Belirtilen bitki bulunamadı.', 404);
  }
  if (currentUser?.role !== 'admin' && Number(plant.user_id) !== extractUserId(currentUser)) {
    throw httpError('Bu bitkiye erişim yetkiniz bulunmuyor.', 403);
  }
  return plant;
}

module.exports = { httpError, parsePositiveId, getOwnedPlant };
