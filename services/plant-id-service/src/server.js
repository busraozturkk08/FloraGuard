// FloraGuard - Tanıma Servisi (Plant.id sarmalayıcı, REST)
// Servis kataloğu: "Tanıma Servisi | Dış API sarmalayıcı | Fotoğraftan tür ve hastalık bulma | Plant.id"
// Gereksinimler: N-01, N-02, N-04 (tür tanıma), D-03, D-04, D-05, D-07 (fotoğrafla teşhis)
//
// Uçlar (gövde: { "image_base64": "..." }):
//   POST /identify   -> { status: identified | not_recognized, confidence, species_id, ... }
//   POST /diagnose   -> { status: diagnosed | healthy | not_recognized, confidence, disease_id, ... }
//   GET  /health
// Uyumluluk: Büşra'nın backend'i (ragClient.js) varsayılan olarak /api/rag/identify ve
// /api/rag/diagnose adreslerini çağırıyor; bu adresler de aynı işi yapar.
//
// Bu servis veritabanına YAZMAZ; kaydı Gateway yapar (plant_identifications, diagnoses).
// Sadece eşleştirme için tür/hastalık kataloğunu okur (veri erişim katmanı üzerinden).

const path = require('path');
const http = require('http');

const PORT = Number(process.env.PLANT_ID_SERVICE_PORT || 4000);
const MAX_BODY_BYTES = 12 * 1024 * 1024; // base64 ~%33 büyür; ~9 MB görsele izin verir

function sendJson(res, statusCode, body) {
  res.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
}

function httpError(message, statusCode) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(httpError('Görsel çok büyük (en fazla ~9 MB).', 413));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {});
      } catch {
        reject(httpError('Gövde geçerli bir JSON değil.', 400));
      }
    });
    req.on('error', reject);
  });
}

// "data:image/jpeg;base64,AAAA..." biçimini de kabul eder, sadece base64 kısmını döner.
function extractBase64(body) {
  const raw = typeof body?.image_base64 === 'string' ? body.image_base64.trim() : '';
  const base64 = raw.replace(/^data:image\/[a-zA-Z+.-]+;base64,/, '').replace(/\s/g, '');
  if (!base64) {
    throw httpError('Görsel (image_base64) gönderilmelidir.', 400);
  }
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(base64)) {
    throw httpError('image_base64 geçerli bir base64 metni değil.', 400);
  }
  return base64;
}

// deps: { plantIdClient, loadCatalog, buildIdentificationResult, buildDiagnosisResult }
// Testlerde sahte bağımlılıklar verilebilsin diye fabrika fonksiyonu olarak yazıldı.
function createServer(deps) {
  const routes = {
    '/identify': async (body) => {
      const image = extractBase64(body);
      const [raw, catalog] = await Promise.all([deps.plantIdClient.identify(image), deps.loadCatalog()]);
      return deps.buildIdentificationResult(raw, catalog.species);
    },
    '/diagnose': async (body) => {
      const image = extractBase64(body);
      const [raw, catalog] = await Promise.all([deps.plantIdClient.assessHealth(image), deps.loadCatalog()]);
      return deps.buildDiagnosisResult(raw, catalog.diseases);
    },
  };
  routes['/api/rag/identify'] = routes['/identify'];
  routes['/api/rag/diagnose'] = routes['/diagnose'];

  return http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    const source = deps.plantIdClient.isMockMode() ? 'mock' : 'plant.id';

    if (req.method === 'GET' && url.pathname === '/health') {
      return sendJson(res, 200, { status: 'ok', service: 'plant-id-service', mode: source });
    }

    const handler = req.method === 'POST' ? routes[url.pathname] : null;
    if (!handler) {
      return sendJson(res, 404, { success: false, message: 'Uç bulunamadı.' });
    }

    try {
      const body = await readJsonBody(req);
      const data = await handler(body);
      return sendJson(res, 200, { success: true, data: { ...data, source } });
    } catch (error) {
      if (!error.statusCode) console.error('[plant-id-service]', error);
      const status = error.statusCode || 500;
      const message =
        status === 503 || status === 502
          ? `${error.message} Fotoğrafla teşhis şu an yapılamıyor; belirtiyle teşhisi kullanabilirsiniz.`
          : error.statusCode
            ? error.message
            : 'Tanıma servisi iç hatası.';
      return sendJson(res, status, { success: false, message });
    }
  });
}

function start() {
  const dotenv = require('dotenv');
  // Önce servisin kendi .env dosyası, yoksa backend/.env okunur (zaten tanımlı değişken ezilmez).
  dotenv.config();
  dotenv.config({ path: path.join(__dirname, '..', '..', '..', 'backend', '.env') });

  const plantIdClient = require('./plantIdClient');
  const { loadCatalog } = require('./dataAccess/catalogRepository');
  const { buildIdentificationResult, buildDiagnosisResult } = require('./matching');

  const server = createServer({ plantIdClient, loadCatalog, buildIdentificationResult, buildDiagnosisResult });
  server.listen(PORT, () => {
    const mode = plantIdClient.isMockMode() ? 'SAHTE MOD (PLANT_ID_API_KEY yok)' : 'Plant.id';
    console.log(`Tanıma Servisi http://localhost:${PORT} adresinde çalışıyor [${mode}]`);
  });
}

if (require.main === module) {
  start();
}

module.exports = { createServer, extractBase64 };
