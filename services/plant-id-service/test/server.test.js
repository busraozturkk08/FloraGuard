// Tanıma Servisi uçtan uca testleri: gerçek Plant.id yerine sahte bir Plant.id sunucusu,
// veritabanı yerine sabit bir katalog kullanılır. node --test

const test = require('node:test');
const assert = require('node:assert');
const http = require('node:http');

const FAKE_PORT = 4911;
const SERVICE_PORT = 4912;
const IMAGE = Buffer.from('sahte-jpeg-baytlari').toString('base64');

let lastRequest = null;
let fakeMode = 'ok';

const fakePlantId = http.createServer((req, res) => {
  let body = '';
  req.on('data', (c) => (body += c));
  req.on('end', () => {
    lastRequest = { url: req.url, apiKey: req.headers['api-key'], body: JSON.parse(body || '{}') };
    res.setHeader('Content-Type', 'application/json');
    if (fakeMode === 'unauthorized') {
      res.statusCode = 401;
      return res.end('{"error":"invalid key"}');
    }
    if (req.url.startsWith('/identification')) {
      return res.end(JSON.stringify({
        result: {
          is_plant: { binary: true, probability: 0.97 },
          classification: { suggestions: [{ name: 'Ocimum basilicum', probability: 0.88, details: { taxonomy: { genus: 'Ocimum' } } }] },
        },
      }));
    }
    return res.end(JSON.stringify({
      result: { is_healthy: { binary: false, probability: 0.2 }, disease: { suggestions: [{ name: 'Spider mites', probability: 0.64 }] } },
    }));
  });
});

let service;

test.before(async () => {
  await new Promise((r) => fakePlantId.listen(FAKE_PORT, r));
  process.env.PLANT_ID_BASE_URL = `http://localhost:${FAKE_PORT}`;
  process.env.PLANT_ID_API_KEY = 'test-anahtari';
  process.env.PLANT_ID_TIMEOUT_MS = '1000';

  const plantIdClient = require('../src/plantIdClient');
  const { buildIdentificationResult, buildDiagnosisResult } = require('../src/matching');
  const { createServer } = require('../src/server');
  const catalog = {
    species: [{ id: 42, common_name: 'Fesleğen', scientific_name: 'Ocimum basilicum' }],
    diseases: [{ id: 8, name: 'Kırmızı Örümcek', external_api_name: 'Spider mites' }],
  };
  service = createServer({ plantIdClient, loadCatalog: async () => catalog, buildIdentificationResult, buildDiagnosisResult });
  await new Promise((r) => service.listen(SERVICE_PORT, r));
});

test.after(() => {
  service.close();
  if (fakePlantId.listening) fakePlantId.close();
});

async function post(path, body) {
  const res = await fetch(`http://localhost:${SERVICE_PORT}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
}

test('tür tanıma: Plant.id\'ye anahtar ve base64 görsel gider, tür ID döner (N-01)', async () => {
  const { status, body } = await post('/identify', { image_base64: `data:image/jpeg;base64,${IMAGE}` });
  assert.strictEqual(status, 200);
  assert.strictEqual(lastRequest.apiKey, 'test-anahtari');
  assert.match(lastRequest.url, /^\/identification\?details=common_names,taxonomy,synonyms/);
  assert.deepStrictEqual(lastRequest.body.images, [IMAGE]); // "data:..." öneki temizlenmiş
  assert.strictEqual(body.data.status, 'identified');
  assert.strictEqual(body.data.species_id, 42);
  assert.strictEqual(body.data.confidence, 0.88);
  assert.strictEqual(body.data.source, 'plant.id');
});

test('fotoğrafla teşhis: hastalık ID döner (D-03, D-04)', async () => {
  const { body } = await post('/diagnose', { image_base64: IMAGE });
  assert.strictEqual(lastRequest.url, '/health_assessment?details=common_names,classification,cause');
  assert.strictEqual(body.data.status, 'diagnosed');
  assert.strictEqual(body.data.disease_id, 8);
});

test('Büşra\'nın backend\'inin çağırdığı /api/rag/* adresleri de çalışır', async () => {
  const { status, body } = await post('/api/rag/diagnose', { image_base64: IMAGE });
  assert.strictEqual(status, 200);
  assert.strictEqual(body.data.disease_id, 8);
});

test('görsel yoksa ya da base64 değilse 400 döner', async () => {
  assert.strictEqual((await post('/identify', {})).status, 400);
  assert.strictEqual((await post('/identify', { image_base64: 'bu base64 değil!' })).status, 400);
});

test('Plant.id anahtarı geçersizse 502 ve belirtiyle teşhis önerisi döner (D-07)', async () => {
  fakeMode = 'unauthorized';
  const { status, body } = await post('/diagnose', { image_base64: IMAGE });
  fakeMode = 'ok';
  assert.strictEqual(status, 502);
  assert.match(body.message, /anahtarı geçersiz.*belirtiyle teşhisi/);
});

test('anahtar yoksa sahte mod çalışır, Plant.id çağrılmaz', async () => {
  delete process.env.PLANT_ID_API_KEY;
  lastRequest = null;
  const { body } = await post('/identify', { image_base64: IMAGE });
  process.env.PLANT_ID_API_KEY = 'test-anahtari';
  assert.strictEqual(lastRequest, null);
  assert.strictEqual(body.data.source, 'mock');
});

test('Plant.id kapalıysa 503 döner', async () => {
  await new Promise((r) => fakePlantId.close(r));
  const { status, body } = await post('/identify', { image_base64: IMAGE });
  assert.strictEqual(status, 503);
  assert.match(body.message, /ulaşılamıyor/);
});
