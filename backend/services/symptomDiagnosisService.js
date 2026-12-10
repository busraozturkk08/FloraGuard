// İş süreci: Belirtiyle teşhis (Gateway -> Teşhis Servisi / SOAP)
// Gereksinimler: D-01, D-02, D-05, D-06, D-07, D-08
const diagnosisSoapClient = require('./clients/diagnosisSoapClient');
const { httpError, parsePositiveId, getOwnedPlant } = require('./plantAccess');

// SOAP cevabında tek eleman dizi yerine nesne olarak gelebilir; her zaman diziye çevir.
function toArray(value) {
  if (value === undefined || value === null) return [];
  return Array.isArray(value) ? value : [value];
}

function toBool(value) {
  return value === true || value === 'true';
}

function parseSymptomIds(raw) {
  const ids = [...new Set(toArray(raw).map(Number))].filter((n) => Number.isInteger(n) && n > 0);
  if (ids.length === 0) {
    throw httpError('En az bir belirti (symptom_ids) seçilmelidir.', 400);
  }
  return ids;
}

async function listSymptoms() {
  const result = await diagnosisSoapClient.call('ListSymptoms', {});
  return toArray(result.symptom).map((s) => ({
    id: Number(s.id),
    name: s.name,
    body_part: s.bodyPart,
  }));
}

async function diagnose(payload, currentUser) {
  const symptomIds = parseSymptomIds(payload.symptom_ids);
  let userPlantId;
  if (payload.user_plant_id !== undefined && payload.user_plant_id !== null && payload.user_plant_id !== '') {
    userPlantId = parsePositiveId(payload.user_plant_id, 'user_plant_id');
    await getOwnedPlant(userPlantId, currentUser);
  }

  const args = { symptomId: symptomIds };
  if (userPlantId) args.userPlantId = userPlantId;

  const result = await diagnosisSoapClient.call('DiagnoseBySymptoms', args);
  return {
    low_confidence: toBool(result.lowConfidence),
    message: result.message,
    candidates: toArray(result.candidate).map((c) => ({
      disease_id: Number(c.diseaseId),
      disease_name: c.diseaseName,
      score: Number(c.score),
      matched_symptoms: Number(c.matchedSymptoms),
      total_symptoms: Number(c.totalSymptoms),
      species_prone: toBool(c.speciesProne),
      description: c.description,
      treatment: c.treatment,
    })),
  };
}

async function getSolution(diseaseId) {
  const id = parsePositiveId(diseaseId, 'hastalık ID');
  const result = await diagnosisSoapClient.call('GetDiseaseSolution', { diseaseId: id });
  return {
    disease_id: Number(result.diseaseId),
    disease_name: result.diseaseName,
    description: result.description,
    steps: toArray(result.step),
  };
}

async function saveDiagnosis(payload, currentUser) {
  const userPlantId = parsePositiveId(payload.user_plant_id, 'user_plant_id');
  await getOwnedPlant(userPlantId, currentUser);

  const args = { userPlantId };
  if (payload.disease_id !== undefined && payload.disease_id !== null && payload.disease_id !== '') {
    args.diseaseId = parsePositiveId(payload.disease_id, 'disease_id');
  }
  if (payload.confidence !== undefined && payload.confidence !== null && payload.confidence !== '') {
    args.confidence = Number(payload.confidence);
  }
  if (payload.symptom_ids !== undefined) {
    args.symptomId = parseSymptomIds(payload.symptom_ids);
  }

  const result = await diagnosisSoapClient.call('SaveDiagnosis', args);
  return { diagnosis_id: Number(result.diagnosisId), status: result.status };
}

async function getHistory(userPlantId, currentUser) {
  const id = parsePositiveId(userPlantId, 'bitki ID');
  await getOwnedPlant(id, currentUser);

  const result = await diagnosisSoapClient.call('GetDiagnosisHistory', { userPlantId: id });
  return toArray(result.item).map((item) => ({
    diagnosis_id: Number(item.diagnosisId),
    disease_id: item.diseaseId === undefined ? null : Number(item.diseaseId),
    disease_name: item.diseaseName ?? null,
    confidence: item.confidence === undefined ? null : Number(item.confidence),
    status: item.status,
    source: item.source,
    created_at: item.createdAt,
  }));
}

module.exports = { listSymptoms, diagnose, getSolution, saveDiagnosis, getHistory };
