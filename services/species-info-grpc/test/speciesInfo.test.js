// Bilgi Servisi testleri: gerçek Perenual yerine sahte bir sunucu kullanılır, veritabanı gerekmez. node --test
const test = require('node:test');
const assert = require('node:assert');
const http = require('node:http');
const grpc = require('@grpc/grpc-js');

const { imageFields, toSpeciesInfo, wateringDays, lightNeed, soilType, minTempC } = require('../src/mapping');

const FIR = {
  id: 1, common_name: 'European Silver Fir', scientific_name: ['Abies alba'], watering: 'Frequent',
  watering_general_benchmark: { value: '5-7', unit: 'days' }, sunlight: ['full sun', 'part shade'],
  soil: ['Rocky', 'Well-drained'], indoor: false, hardiness: { min: '7', max: '7' },
};
const KAPALI = 'Upgrade Plans To Premium/Supreme';
const LOCKED = { ...FIR, id: 2, watering: KAPALI, watering_general_benchmark: KAPALI, sunlight: KAPALI };

let mode = 'ok';
let hits = 0;
const fake = http.createServer((req, res) => {
  hits += 1;
  res.setHeader('Content-Type', 'application/json');
  if (mode === 'quota') { res.statusCode = 429; return res.end('{}'); }
  if (req.url.startsWith('/species-list')) return res.end(JSON.stringify({ data: [FIR] }));
  if (req.url.startsWith('/species/details/1?')) return res.end(JSON.stringify(FIR));
  if (req.url.startsWith('/species/details/2?')) return res.end(JSON.stringify(LOCKED));
  res.statusCode = 404;
  return res.end('{}');
});

let server;
let client;
const call = (method, request) =>
  new Promise((resolve, reject) => client[method](request, (e, r) => (e ? reject(e) : resolve(r))));

test.before(async () => {
  await new Promise((r) => fake.listen(0, r));
  process.env.PERENUAL_BASE_URL = `http://localhost:${fake.address().port}`;
  process.env.PERENUAL_API_KEY = 'test-anahtari';
  process.env.PERENUAL_MOCK = 'false';
  const { createServer, proto } = require('../src/server');
  server = createServer();
  const port = await new Promise((resolve, reject) =>
    server.bindAsync('127.0.0.1:0', grpc.ServerCredentials.createInsecure(), (e, p) => (e ? reject(e) : resolve(p))));
  client = new proto.SpeciesInfoService(`127.0.0.1:${port}`, grpc.credentials.createInsecure());
});
test.after(() => {
  client.close();
  server.forceShutdown();
  fake.close();
});

test('sulama: aralığın ortalaması, yoksa kelime, o da yoksa null', () => {
  assert.strictEqual(wateringDays(FIR), 6);
  assert.strictEqual(wateringDays({ watering_general_benchmark: { value: '1-2', unit: 'weeks' } }), 11);
  assert.strictEqual(wateringDays({ watering: 'Minimum', watering_general_benchmark: { value: null, unit: 'days' } }), 14);
  assert.strictEqual(wateringDays({ watering: KAPALI }), null);
});

test('resim: adres ve lisans alınır; ücretsiz planda kapalı resim sayılmaz', () => {
  const image = { license_name: 'Attribution License', license_url: 'https://creativecommons.org/licenses/by/2.0/', regular_url: 'https://x/a.jpg' };
  assert.deepStrictEqual(imageFields({ default_image: image }), {
    image_url: 'https://x/a.jpg', image_license: 'Attribution License', image_license_url: image.license_url,
  });
  assert.strictEqual(imageFields({ default_image: { ...image, regular_url: 'https://x/upgrade_access.jpg?a=1' } }).image_url, '');
  assert.strictEqual(imageFields({ default_image: null }).image_url, '');
});

test('ışık, toprak ve en düşük sıcaklık tablomuzun değerlerine çevrilir', () => {
  assert.strictEqual(lightNeed(FIR), 'high');
  assert.strictEqual(lightNeed({ sunlight: ['part shade'] }), 'medium');
  assert.strictEqual(lightNeed({ sunlight: 'full_shade' }), 'low');
  assert.strictEqual(soilType(FIR), 'well_drained');
  assert.strictEqual(soilType({ soil: [] }), '');
  assert.strictEqual(minTempC(FIR), -18);
  assert.strictEqual(minTempC({}), undefined);
});

test('adın sonundaki yıldız temizlenir', () => {
  const info = toSpeciesInfo({ ...FIR, common_name: 'Aoyagi Japanese Maple*' }, 'perenual');
  assert.strictEqual(info.common_name, 'Aoyagi Japanese Maple');
});

test('kapalı tür için değer uydurulmaz', () => {
  assert.strictEqual(toSpeciesInfo(LOCKED, 'perenual'), null);
});

test('arama ikinci kez istenirse önbellekten gelir', async () => {
  const before = hits;
  const first = await call('SearchSpecies', { query: 'Abies' });
  const second = await call('SearchSpecies', { query: 'abies' });
  assert.strictEqual(first.results[0].scientific_name, 'Abies alba');
  assert.strictEqual(first.cached, false);
  assert.strictEqual(second.cached, true);
  assert.strictEqual(hits, before + 1);
});

test('ayrıntı gRPC üzerinden gelir', async () => {
  const info = await call('GetSpecies', { external_id: 1 });
  assert.strictEqual(info.watering_interval_days, 6);
  assert.strictEqual(info.min_temp_c, -18);
  assert.strictEqual(info.habitat, 'outdoor');
  assert.strictEqual(info.source, 'perenual');
});

test('hatalar doğru gRPC koduna çevrilir', async () => {
  await assert.rejects(call('SearchSpecies', { query: 'ab' }), { code: grpc.status.INVALID_ARGUMENT });
  await assert.rejects(call('GetSpecies', { external_id: 2 }), { code: grpc.status.FAILED_PRECONDITION });
  await assert.rejects(call('GetSpecies', { external_id: 99 }), { code: grpc.status.NOT_FOUND });
  mode = 'quota';
  await assert.rejects(call('SearchSpecies', { query: 'baska' }), { code: grpc.status.UNAVAILABLE });
  mode = 'ok';
});
