const plantIdentificationRepository = require('../repositories/plantIdentificationRepository');
const ragClient = require('./ragClient');
const { decodeImage, saveImage } = require('../utils/imageStore');
const {
  VALID_IDENTIFICATION_STATUSES,
  normalizeConfidence,
  normalizeIdentificationStatus,
} = require('../utils/ragNormalizer');

function validateId(id) {
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    const err = new Error('Geçersiz bitki tanımlama ID değeri.');
    err.statusCode = 400;
    throw err;
  }
  return numericId;
}

function extractUserId(user) {
  const rawId = user?.id ?? user?.userId ?? user?.sub;
  const numericId = Number(rawId);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    const err = new Error('Kimlik doğrulama bilgisi geçersiz.');
    err.statusCode = 401;
    throw err;
  }
  return numericId;
}

async function getAllIdentifications(currentUser) {
  const rows = await plantIdentificationRepository.findAllIdentifications();
  if (!currentUser || currentUser.role === 'admin') {
    return rows;
  }
  const currentUserId = extractUserId(currentUser);
  return rows.filter((item) => Number(item.user_id) === currentUserId);
}

async function getIdentificationById(id, currentUser) {
  const numericId = validateId(id);
  const item = await plantIdentificationRepository.findIdentificationById(numericId);
  if (!item) {
    const err = new Error('Bitki tanımlama kaydı bulunamadı.');
    err.statusCode = 404;
    throw err;
  }
  if (currentUser && currentUser.role !== 'admin') {
    const currentUserId = extractUserId(currentUser);
    if (Number(item.user_id) !== currentUserId) {
      const err = new Error('Bu bitki tanımlama kaydına erişim yetkiniz bulunmuyor.');
      err.statusCode = 403;
      throw err;
    }
  }
  return item;
}

async function addIdentification(payload, currentUser) {
  const hasAuthUser = Boolean(currentUser);
  const currentUserId = hasAuthUser ? extractUserId(currentUser) : null;

  const requestedUserId =
    payload.user_id !== undefined && payload.user_id !== null && payload.user_id !== ''
      ? Number(payload.user_id)
      : null;

  if (requestedUserId !== null && (!Number.isInteger(requestedUserId) || requestedUserId <= 0)) {
    const err = new Error('Geçerli bir user_id girilmelidir.');
    err.statusCode = 400;
    throw err;
  }

  let targetUserId;
  if (hasAuthUser) {
    if (currentUser.role !== 'admin' && requestedUserId !== null && requestedUserId !== currentUserId) {
      const err = new Error('Başka bir kullanıcı adına bitki tanımlama kaydı oluşturamazsınız.');
      err.statusCode = 403;
      throw err;
    }
    targetUserId =
      currentUser.role === 'admin' && requestedUserId !== null ? requestedUserId : currentUserId;
  } else {
    targetUserId = requestedUserId;
  }

  if (!Number.isInteger(targetUserId) || targetUserId <= 0) {
    const err = new Error('Geçerli bir user_id girilmelidir.');
    err.statusCode = 400;
    throw err;
  }

  const rawSpeciesId =
    payload.species_id !== undefined && payload.species_id !== null && payload.species_id !== ''
      ? Number(payload.species_id)
      : null;
  // Fotoğraf gönderildiyse yol sunucuda üretilir; istemcinin image_path'i yalnızca fotoğraf yoksa kullanılır.
  const image =
    typeof payload.image_base64 === 'string' && payload.image_base64.trim()
      ? decodeImage(payload.image_base64)
      : null;
  const imageBase64 = image ? image.base64 : null;
  let imagePath = !image && typeof payload.image_path === 'string' ? payload.image_path.trim() : '';

  if (rawSpeciesId !== null && (!Number.isInteger(rawSpeciesId) || rawSpeciesId <= 0)) {
    const err = new Error('Geçerli bir species_id girilmelidir.');
    err.statusCode = 400;
    throw err;
  }

  if (!imagePath && !image) {
    const err = new Error('Fotoğraf (image_base64) gönderilmelidir.');
    err.statusCode = 400;
    throw err;
  }

  let ragResult = null;
  const hasPrecomputedResult =
    payload.llm_raw_result !== undefined ||
    payload.confidence !== undefined ||
    payload.status !== undefined;

  if (!hasPrecomputedResult && process.env.RAG_SERVICE_URL) {
    ragResult = await ragClient.requestPlantIdentification({
      user_id: targetUserId,
      ...(imagePath ? { image_path: imagePath } : {}),
      ...(imageBase64 ? { image_base64: imageBase64 } : {}),
    });
  }

  const ragData = ragResult?.data && typeof ragResult.data === 'object' ? ragResult.data : ragResult;

  const llmRawResult =
    payload.llm_raw_result !== undefined
      ? payload.llm_raw_result
      : ragResult ?? null;

  const rawConfidence =
    payload.confidence !== undefined && payload.confidence !== ''
      ? payload.confidence
      : ragData?.confidence;
  const confidence = normalizeConfidence(rawConfidence);

  if (rawConfidence !== undefined && rawConfidence !== null && rawConfidence !== '' && confidence === null) {
    const err = new Error('Güven skoru (confidence) 0 ile 1 arasında olmalıdır.');
    err.statusCode = 400;
    throw err;
  }

  const rawStatus =
    typeof payload.status === 'string' && payload.status.trim()
      ? payload.status.trim().toLowerCase()
      : ragData?.status;

  if (
    typeof payload.status === 'string' &&
    payload.status.trim() &&
    !VALID_IDENTIFICATION_STATUSES.includes(rawStatus)
  ) {
    const err = new Error(
      `Geçersiz durum (status). İzin verilen değerler: ${VALID_IDENTIFICATION_STATUSES.join(', ')}`
    );
    err.statusCode = 400;
    throw err;
  }

  const status = normalizeIdentificationStatus(rawStatus);

  const ragSpeciesId =
    ragData?.species_id !== undefined && ragData?.species_id !== null
      ? Number(ragData.species_id)
      : null;
  const speciesId =
    rawSpeciesId ??
    (ragSpeciesId && Number.isInteger(ragSpeciesId) && ragSpeciesId > 0 ? ragSpeciesId : null);

  // Dosya, servis başarılı cevap verdikten sonra yazılır; servis hata verirse diskte sahipsiz dosya kalmaz.
  if (image) {
    imagePath = await saveImage(image);
  }

  return plantIdentificationRepository.createIdentification({
    user_id: targetUserId,
    species_id: speciesId,
    image_path: imagePath,
    llm_raw_result: llmRawResult,
    confidence,
    status,
  });
}

module.exports = {
  getAllIdentifications,
  getIdentificationById,
  addIdentification,
};