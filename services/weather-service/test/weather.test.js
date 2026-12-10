// Hava Servisi testleri (Node'un yerleşik test aracı: node --test)
// Gerçek Open-Meteo yerine sahte bir sunucu kullanılır; internet gerekmez.

const test = require('node:test');
const assert = require('node:assert');
const http = require('node:http');

const FAKE_PORT = 4901;
const SERVICE_PORT = 4902;

let geocodeCalls = 0;
let forecastCalls = 0;

const fakeOpenMeteo = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  res.setHeader('Content-Type', 'application/json');
  if (url.pathname === '/geo') {
    geocodeCalls += 1;
    const name = url.searchParams.get('name');
    if (name === 'Yokşehir') return res.end(JSON.stringify({ generationtime_ms: 0.1 }));
    return res.end(JSON.stringify({ results: [{ name: 'İzmir', latitude: 38.41, longitude: 27.14 }] }));
  }
  if (url.pathname === '/forecast') {
    forecastCalls += 1;
    return res.end(
      JSON.stringify({
        current: { time: '2026-12-10T19:00', temperature_2m: 14.26, relative_humidity_2m: 81.4, precipitation: 0.2 },
        daily: {
          time: ['2026-12-10', '2026-12-11', '2026-12-12'],
          temperature_2m_max: [16.1, 31.0, 9.0],
          temperature_2m_min: [9.0, 20.0, 1.5],
          precipitation_sum: [4.3, 0, 0.4],
          relative_humidity_2m_mean: [85.2, 60, 70],
        },
      })
    );
  }
  res.statusCode = 404;
  res.end('{}');
});

let service;

test.before(async () => {
  await new Promise((r) => fakeOpenMeteo.listen(FAKE_PORT, r));
  process.env.OPEN_METEO_GEOCODING_URL = `http://localhost:${FAKE_PORT}/geo`;
  process.env.OPEN_METEO_FORECAST_URL = `http://localhost:${FAKE_PORT}/forecast`;
  process.env.OPEN_METEO_TIMEOUT_MS = '1000';
  ({ server: service } = require('../src/server'));
  await new Promise((r) => service.listen(SERVICE_PORT, r));
});

test.after(() => {
  service.close();
  if (fakeOpenMeteo.listening) fakeOpenMeteo.close();
});

async function get(path) {
  const res = await fetch(`http://localhost:${SERVICE_PORT}${path}`);
  return { status: res.status, body: await res.json() };
}

test('şehir verilmezse 400 döner', async () => {
  const { status, body } = await get('/forecast');
  assert.strictEqual(status, 400);
  assert.strictEqual(body.success, false);
});

test('anlık hava ve 3 günlük tahmin döner (H-01)', async () => {
  const { status, body } = await get('/forecast?city=' + encodeURIComponent('İzmir'));
  assert.strictEqual(status, 200);
  const d = body.data;
  assert.strictEqual(d.city, 'İzmir');
  assert.deepStrictEqual(d.current, { time: '2026-12-10T19:00', temperature_c: 14.3, humidity: 81, rain_mm: 0.2 });
  assert.strictEqual(d.daily.length, 3);
  assert.deepStrictEqual(d.daily[0], {
    date: '2026-12-10', temp_min_c: 9, temp_max_c: 16.1, rain_mm: 4.3, humidity_mean: 85,
  });
  assert.strictEqual(d.cached, false);
});

test('yağmur, sıcak ve don uyarıları üretilir (H-02, H-03, H-04)', async () => {
  const { body } = await get('/forecast?city=' + encodeURIComponent('İzmir'));
  const types = body.data.warnings.map((w) => `${w.date}:${w.type}`);
  assert.deepStrictEqual(types, ['2026-12-10:rain', '2026-12-11:heat', '2026-12-12:frost']);
});

test('ikinci istek önbellekten gelir, Open-Meteo tekrar çağrılmaz', async () => {
  const before = forecastCalls;
  const { body } = await get('/forecast?city=' + encodeURIComponent('izmir'));
  assert.strictEqual(body.data.cached, true);
  assert.strictEqual(forecastCalls, before);
});

test('bulunamayan şehir 404 döner', async () => {
  const { status, body } = await get('/forecast?city=' + encodeURIComponent('Yokşehir'));
  assert.strictEqual(status, 404);
  assert.match(body.message, /bulunamadı/);
});

test('Open-Meteo çökerse anlaşılır 503 hatası döner (H-05)', async () => {
  await new Promise((r) => fakeOpenMeteo.close(r));
  const { status, body } = await get('/forecast?city=Ankara');
  assert.strictEqual(status, 503);
  assert.match(body.message, /ulaşılamıyor|zaman aşımı/);
});
