const diagnosisRepository = require('../repositories/diagnosisRepository');
const diseaseRepository = require('../repositories/diseaseRepository');
const userPlantRepository = require('../repositories/userPlantRepository');
const ragClient = require('./ragClient');
const { decodeImage, saveImage } = require('../utils/imageStore');
const { getOwnedPlant } = require('./plantAccess');
const {
  VALID_DIAGNOSIS_STATUSES,
  normalizeConfidence,
  normalizeDiagnosisStatus,
} = require('../utils/ragNormalizer');

const VALID_DIAGNOSIS_SOURCES = ['photo', 'symptom'];

function validateId(id) {
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    const err = new Error('Geçersiz teşhis ID değeri.');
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

async function getAllDiagnoses() {
  return diagnosisRepository.findAllDiagnoses();
}

async function getDiagnosisById(id, currentUser) {
  const numericId = validateId(id);
  const diagnosis = await diagnosisRepository.findDiagnosisById(numericId);
  if (!diagnosis) {
    const err = new Error('Teşhis kaydı bulunamadı.');
    err.statusCode = 404;
    throw err;
  }
  await getOwnedPlant(diagnosis.user_plant_id, currentUser);
  return diagnosis;
}

async function addDiagnosis(payload, currentUser) {
  const hasAuthUser = Boolean(currentUser);
  const currentUserId = hasAuthUser ? extractUserId(currentUser) : null;

  const userPlantId = Number(payload.user_plant_id);
  const rawDiseaseId =
    payload.disease_id !== undefined && payload.disease_id !== null && payload.disease_id !== ''
      ? Number(payload.disease_id)
      : null;
  const rawSource =
    typeof payload.source === 'string' && payload.source.trim()
      ? payload.source.trim().toLowerCase()
      : 'photo';
  // Fotoğraf gönderildiyse yol sunucuda üretilir; istemcinin image_path'i yalnızca fotoğraf yoksa kullanılır.
  const image =
    typeof payload.image_base64 === 'string' && payload.image_base64.trim()
      ? decodeImage(payload.image_base64)
      : null;
  const imageBase64 = image ? image.base64 : null;
  let imagePath =
    !image && typeof payload.image_path === 'string' && payload.image_path.trim()
      ? payload.image_path.trim()
      : null;

  if (!Number.isInteger(userPlantId) || userPlantId <= 0) {
    const err = new Error('Geçerli bir user_plant_id girilmelidir.');
    err.statusCode = 400;
    throw err;
  }

  if (rawDiseaseId !== null && (!Number.isInteger(rawDiseaseId) || rawDiseaseId <= 0)) {
    const err = new Error('Geçerli bir disease_id girilmelidir.');
    err.statusCode = 400;
    throw err;
  }

  if (!VALID_DIAGNOSIS_SOURCES.includes(rawSource)) {
    const err = new Error(
      `Geçersiz kaynak (source). İzin verilen değerler: ${VALID_DIAGNOSIS_SOURCES.join(', ')}`
    );
    err.statusCode = 400;
    throw err;
  }

  if (rawSource === 'photo' && !imagePath && !image) {
    const err = new Error('Fotoğraflı teşhis için fotoğraf (image_base64) gönderilmelidir.');
    err.statusCode = 400;
    throw err;
  }

  const ownerId = await userPlantRepository.findUserPlantOwnerId(userPlantId);
  if (ownerId === null) {
    const err = new Error('Belirtilen kullanıcı bitkisi bulunamadı.');
    err.statusCode = 404;
    throw err;
  }

  if (hasAuthUser && currentUser.role !== 'admin' && ownerId !== currentUserId) {
    const err = new Error('Başka bir kullanıcıya ait bitki için teşhis kaydı oluşturamazsınız.');
    err.statusCode = 403;
    throw err;
  }

  let ragResult = null;
  const hasPrecomputedResult =
    payload.llm_raw_result !== undefined ||
    payload.confidence !== undefined ||
    payload.status !== undefined;

  if (!hasPrecomputedResult && rawSource === 'photo' && process.env.RAG_SERVICE_URL) {
    ragResult = await ragClient.requestDiseaseDiagnosis({
      user_plant_id: userPlantId,
      ...(imagePath ? { image_path: imagePath } : {}),
      ...(imageBase64 ? { image_base64: imageBase64 } : {}),
      user_id: currentUserId ?? ownerId,
    });
  }

  const ragData = ragResult?.data && typeof ragResult.data === 'object' ? ragResult.data : ragResult;

  // Tanıma Servisi hastalık listesini 10 dakika bellekte tutar; bu arada silinen bir hastalığı
  // döndürebilir. Listemizde artık yoksa sonuç "tanınamadı" sayılır.
  if (ragData?.disease_id && !(await diseaseRepository.findDiseaseById(ragData.disease_id))) {
    Object.assign(ragData, {
      disease_id: null,
      disease_name: null,
      status: 'not_recognized',
      message: 'Fotoğraftaki sorun sistemimizdeki hastalıklarla eşleşmedi.',
    });
  }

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
    !VALID_DIAGNOSIS_STATUSES.includes(rawStatus)
  ) {
    const err = new Error(
      `Geçersiz durum (status). İzin verilen değerler: ${VALID_DIAGNOSIS_STATUSES.join(', ')}`
    );
    err.statusCode = 400;
    throw err;
  }

  const status = normalizeDiagnosisStatus(rawStatus);

  const ragDiseaseId =
    ragData?.disease_id !== undefined && ragData?.disease_id !== null
      ? Number(ragData.disease_id)
      : null;
  const diseaseId =
    rawDiseaseId ??
    (ragDiseaseId && Number.isInteger(ragDiseaseId) && ragDiseaseId > 0 ? ragDiseaseId : null);

  // Dosya, servis başarılı cevap verdikten sonra yazılır; servis hata verirse diskte sahipsiz dosya kalmaz.
  if (rawSource === 'photo' && image) {
    imagePath = await saveImage(image);
  }

  return diagnosisRepository.createDiagnosis({
    user_plant_id: userPlantId,
    disease_id: diseaseId,
    image_path: imagePath,
    llm_raw_result: llmRawResult,
    confidence,
    status,
    source: rawSource,
  });
}

module.exports = {
  getAllDiagnoses,
  getDiagnosisById,
  addDiagnosis,
};