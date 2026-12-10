// FloraGuard - Teşhis Servisi (SOAP)
// Servis kataloğu: "Teşhis Servisi | SOAP | Belirtiyle teşhis, teşhis kaydet, geçmişi getir"
// Sözleşme: contracts/diagnosis.wsdl  (çalışırken: http://localhost:4002/soap/diagnosis?wsdl)
//
// Not: Yetki kontrolünü (bu bitki bu kullanıcının mı?) Gateway yapar.
// Bu servis sadece iç ağdan, Gateway tarafından çağrılmak üzere tasarlanmıştır.

const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

// Önce servisin kendi .env dosyası, yoksa backend/.env okunur (zaten tanımlı değişken ezilmez).
dotenv.config();
dotenv.config({ path: path.join(__dirname, '..', '..', '..', 'backend', '.env') });
const http = require('http');
const soap = require('soap');

const repository = require('./dataAccess/diagnosisRepository');
const {
  toIntArray,
  rankCandidates,
  buildDiagnosisMessage,
  splitTreatmentSteps,
} = require('./diagnosisLogic');

const PORT = Number(process.env.DIAGNOSIS_SOAP_PORT || 4002);
const SOAP_PATH = '/soap/diagnosis';
const WSDL_PATH = path.join(__dirname, '..', '..', '..', 'contracts', 'diagnosis.wsdl');

// SOAP 1.1 hata (Fault) nesnesi
function soapFault(message, code = 'soap:Client', statusCode = 400) {
  return { Fault: { faultcode: code, faultstring: message, statusCode } };
}

function requirePositiveInt(value, fieldName) {
  const n = Number(value);
  if (!Number.isInteger(n) || n <= 0) {
    throw soapFault(`Geçerli bir ${fieldName} girilmelidir.`);
  }
  return n;
}

function optionalPositiveInt(value, fieldName) {
  if (value === undefined || value === null || value === '') return null;
  return requirePositiveInt(value, fieldName);
}

// Beklenmeyen (veritabanı vb.) hataları istemciye ayrıntı sızdırmadan Fault'a çevirir.
function wrap(handler) {
  return async (args) => {
    try {
      return await handler(args || {});
    } catch (error) {
      if (error && error.Fault) throw error;
      console.error('[diagnosis-soap]', error);
      if (error && error.code === '23503') {
        throw soapFault('İlişkili kayıt (bitki veya hastalık) bulunamadı.');
      }
      throw soapFault('Teşhis servisi iç hatası.', 'soap:Server', 500);
    }
  };
}

const operations = {
  // Arayüzde belirti seçim listesi için
  ListSymptoms: wrap(async () => {
    const rows = await repository.findAllSymptoms();
    return {
      symptom: rows.map((r) => ({ id: r.id, name: r.name, bodyPart: r.body_part })),
    };
  }),

  // D-01 belirtiyle teşhis, D-05 düşük olasılık, D-08 tür yatkınlığı
  DiagnoseBySymptoms: wrap(async (args) => {
    const symptomIds = toIntArray(args.symptomId);
    if (symptomIds.length === 0) {
      throw soapFault('En az bir belirti (symptomId) seçilmelidir.');
    }
    const userPlantId = optionalPositiveInt(args.userPlantId, 'userPlantId');

    const rows = await repository.findCandidateDiseases(symptomIds, userPlantId);
    const candidates = rankCandidates(rows, symptomIds.length);
    const { lowConfidence, message } = buildDiagnosisMessage(candidates);

    return { lowConfidence, message, candidate: candidates };
  }),

  // D-02 açıklama ve adım adım çözüm
  GetDiseaseSolution: wrap(async (args) => {
    const diseaseId = requirePositiveInt(args.diseaseId, 'diseaseId');
    const disease = await repository.findDiseaseById(diseaseId);
    if (!disease) {
      throw soapFault('Hastalık bulunamadı.', 'soap:Client', 404);
    }
    return {
      diseaseId: disease.id,
      diseaseName: disease.name,
      description: disease.symptoms,
      step: splitTreatmentSteps(disease.treatment),
    };
  }),

  // D-06 teşhisi bitkinin geçmişine kaydet
  SaveDiagnosis: wrap(async (args) => {
    const userPlantId = requirePositiveInt(args.userPlantId, 'userPlantId');
    const diseaseId = optionalPositiveInt(args.diseaseId, 'diseaseId');

    let confidence = null;
    if (args.confidence !== undefined && args.confidence !== null && args.confidence !== '') {
      confidence = Number(args.confidence);
      if (Number.isNaN(confidence) || confidence < 0 || confidence > 1) {
        throw soapFault('Güven skoru (confidence) 0 ile 1 arasında olmalıdır.');
      }
      confidence = Math.round(confidence * 1000) / 1000;
    }

    const saved = await repository.createSymptomDiagnosis({
      userPlantId,
      diseaseId,
      confidence,
      symptomIds: toIntArray(args.symptomId),
    });
    return { diagnosisId: saved.id, status: saved.status };
  }),

  // D-06 teşhis geçmişi (fotoğraflı + belirtili)
  GetDiagnosisHistory: wrap(async (args) => {
    const userPlantId = requirePositiveInt(args.userPlantId, 'userPlantId');
    const rows = await repository.findHistoryByUserPlant(userPlantId);
    return {
      item: rows.map((r) => ({
        diagnosisId: r.id,
        diseaseId: r.disease_id ?? undefined,
        diseaseName: r.disease_name ?? undefined,
        confidence: r.confidence === null ? undefined : Number(r.confidence),
        status: r.status,
        source: r.source,
        createdAt: new Date(r.created_at).toISOString(),
      })),
    };
  }),
};

// WSDL'deki <service name> ve <port name> ile birebir aynı olmalı
const serviceDefinition = {
  DiagnosisService: {
    DiagnosisPort: operations,
  },
};

function start() {
  const wsdlXml = fs.readFileSync(WSDL_PATH, 'utf8');
  const server = http.createServer((req, res) => {
    if (req.url === '/health') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ status: 'ok', service: 'diagnosis-soap' }));
    }
    res.writeHead(404);
    res.end();
  });

  server.listen(PORT, () => {
    soap.listen(server, SOAP_PATH, serviceDefinition, wsdlXml);
    console.log(`Teşhis Servisi (SOAP) http://localhost:${PORT}${SOAP_PATH}?wsdl adresinde çalışıyor`);
  });
}

if (require.main === module) {
  start();
}

module.exports = { operations };
