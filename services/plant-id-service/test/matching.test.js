// Eşleştirme testleri: node --test (veritabanı ve internet gerekmez)
// Satırlar seed verisindeki gerçek kayıtlardan alınmıştır.

const test = require('node:test');
const assert = require('node:assert');
const {
  normalizeName,
  matchSpecies,
  matchDisease,
  buildIdentificationResult,
  buildDiagnosisResult,
} = require('../src/matching');

const species = [
  { id: 1, common_name: 'Orkide', scientific_name: 'Phalaenopsis' },
  { id: 2, common_name: 'Monstera', scientific_name: 'Monstera deliciosa' },
  { id: 5, common_name: 'Aloe Vera', scientific_name: 'Aloe vera' },
  { id: 6, common_name: 'Kaktüs', scientific_name: 'Cactaceae' },
  { id: 16, common_name: 'Hint İnciri', scientific_name: 'Opuntia ficus-indica' },
  { id: 36, common_name: 'Çilek', scientific_name: 'Fragaria ananassa' },
  { id: 49, common_name: 'Ağaç Aloe', scientific_name: 'Aloe arborescens' },
  { id: 8, common_name: 'Yılan Bitkisi', scientific_name: 'Sansevieria trifasciata' },
];

const diseases = [
  { id: 1, name: 'Külleme', external_api_name: 'Powdery mildew' },
  { id: 8, name: 'Kırmızı Örümcek', external_api_name: 'Spider mites' },
];

const sug = (name, probability, taxonomy) => ({ name, probability, details: taxonomy ? { taxonomy } : {} });

test('melez işareti (×) ve büyük-küçük harf farkı yok sayılır', () => {
  assert.strictEqual(normalizeName('Fragaria × ananassa'), 'fragaria ananassa');
  assert.strictEqual(normalizeName('Fragaria x ananassa'), 'fragaria ananassa');
  assert.strictEqual(normalizeName('  Monstera   Deliciosa '), 'monstera deliciosa');
});

test('tam bilimsel ad eşleşir (N-01)', () => {
  const m = matchSpecies([sug('Fragaria × ananassa', 0.91)], species);
  assert.strictEqual(m.row.id, 36);
  assert.strictEqual(m.level, 'species');
});

test('güncel ad farklıysa eski ad (synonym) ile eşleşir', () => {
  const s = { name: 'Dracaena trifasciata', probability: 0.9, details: { synonyms: ['Sansevieria trifasciata', 'Sansevieria laurentii'] } };
  const m = matchSpecies([s], species);
  assert.strictEqual(m.row.id, 8);
  assert.strictEqual(m.level, 'species');
});

test('aynı cinsten farklı tür, tam adı kayıtlı türle eşleşmez (Aloe vera ≠ Aloe arborescens)', () => {
  const m = matchSpecies([sug('Aloe arborescens', 0.8), sug('Aloe vera', 0.1)], species);
  assert.strictEqual(m.row.id, 49);
  const none = matchSpecies([sug('Aloe ferox', 0.9)], species);
  assert.strictEqual(none, null);
});

test('sadece cinsi kayıtlı türler cinsten, kaktüs familyadan eşleşir', () => {
  assert.strictEqual(matchSpecies([sug('Phalaenopsis amabilis', 0.7)], species).level, 'genus');
  const cactus = matchSpecies([sug('Echinopsis oxygona', 0.6, { genus: 'Echinopsis', family: 'Cactaceae' })], species);
  assert.strictEqual(cactus.row.id, 6);
  assert.strictEqual(cactus.level, 'family');
});

test('tam ad, familyadan önce gelir (Opuntia kaktüs ama kendi kaydı var)', () => {
  const m = matchSpecies([sug('Opuntia ficus-indica', 0.9, { genus: 'Opuntia', family: 'Cactaceae' })], species);
  assert.strictEqual(m.row.id, 16);
});

test('listede olmayan tür "not_recognized" döner, yeni tür eklenmez (Ekim kararı)', () => {
  const r = buildIdentificationResult({ result: { is_plant: { binary: true, probability: 0.99 }, classification: { suggestions: [sug('Quercus robur', 0.95)] } } }, species);
  assert.strictEqual(r.status, 'not_recognized');
  assert.strictEqual(r.species_id, null);
  assert.strictEqual(r.candidates[0].name, 'Quercus robur');
});

test('fotoğrafta bitki yoksa "not_recognized" döner', () => {
  const r = buildIdentificationResult({ result: { is_plant: { binary: false, probability: 0.02 }, classification: { suggestions: [] } } }, species);
  assert.strictEqual(r.status, 'not_recognized');
  assert.match(r.message, /bitki tespit edilemedi/);
});

test('düşük olasılıkta tür bulunur ama "emin değil" denir (N-04)', () => {
  const r = buildIdentificationResult({ result: { is_plant: { binary: true }, classification: { suggestions: [sug('Monstera deliciosa', 0.21)] } } }, species);
  assert.strictEqual(r.status, 'identified');
  assert.strictEqual(r.species_id, 2);
  assert.strictEqual(r.low_confidence, true);
  assert.match(r.message, /emin değil/);
});

test('hastalık İngilizce adından external_api_name ile eşleşir (D-03, D-04)', () => {
  const r = buildDiagnosisResult({ result: { is_healthy: { binary: false, probability: 0.1 }, disease: { suggestions: [sug('Fungi', 0.5), sug('powdery mildew', 0.42)] } } }, diseases);
  assert.strictEqual(r.status, 'diagnosed');
  assert.strictEqual(r.disease_id, 1);
  assert.strictEqual(r.confidence, 0.42);
});

test('sağlıklı bitki "healthy" döner', () => {
  const r = buildDiagnosisResult({ result: { is_healthy: { binary: true, probability: 0.93 }, disease: { suggestions: [] } } }, diseases);
  assert.strictEqual(r.status, 'healthy');
  assert.strictEqual(r.disease_id, null);
});

test('eşleşmeyen hastalıkta belirtiyle teşhis önerilir (D-07)', () => {
  const r = buildDiagnosisResult({ result: { is_healthy: { binary: false }, disease: { suggestions: [sug('Nutrient deficiency', 0.6)] } } }, diseases);
  assert.strictEqual(r.status, 'not_recognized');
  assert.match(r.message, /Belirtiyle teşhisi/);
});

// --- Bilimsel adla gelen hastalıklar (19 Aralık gerçek Plant.id denemesi) ---
const allDiseases = [
  'Powdery mildew', 'Downy mildew', 'Gray mold', 'Root rot', 'Leaf spot', 'Rust', 'Leaf blight', 'Spider mites',
  'Aphids', 'Mealybugs', 'Whitefly', 'Fusarium wilt', 'Scale insects', 'Olive peacock spot',
].map((n, i) => ({ id: i + 1, name: n, external_api_name: n }));
const diseaseOf = (name, details) => matchDisease([{ name, probability: 0.7, details }], allDiseases)?.row.name ?? null;

test('Plant.id bilimsel ad döndürünce hastalık bulunur (Erysiphaceae = külleme)', () => {
  const r = buildDiagnosisResult(
    { result: { is_healthy: { binary: false, probability: 0.02 }, disease: { suggestions: [sug('Erysiphaceae', 0.71)] } } },
    diseases
  );
  assert.strictEqual(r.status, 'diagnosed');
  assert.strictEqual(r.disease_name, 'Külleme');
  assert.strictEqual(r.candidates[0].name, 'Külleme (Erysiphaceae)');
});

test('diseaseTaxa anahtarları ile external_api_name birebir aynı küme', () => {
  assert.deepStrictEqual(Object.keys(require('../src/diseaseTaxa')).sort(), allDiseases.map((d) => d.name).sort());
});

test('cins, tür ve familya adları doğru hastalığa gider', () => {
  assert.strictEqual(diseaseOf('Podosphaera xanthii'), 'Powdery mildew');
  assert.strictEqual(diseaseOf('Plasmopara viticola'), 'Downy mildew');
  assert.strictEqual(diseaseOf('Tetranychidae'), 'Spider mites');
  assert.strictEqual(diseaseOf('Phytophthora infestans'), 'Leaf blight');
  assert.strictEqual(diseaseOf('Phytophthora cinnamomi'), 'Root rot');
});

test('sınıflandırmada özel ad genel addan önce gelir', () => {
  assert.strictEqual(diseaseOf('bilinmeyen', { classification: ['Oomycota', 'Peronosporaceae', 'Phytophthora'] }), 'Root rot');
  assert.strictEqual(diseaseOf('bilinmeyen', { classification: ['Insecta', 'Coccoidea', 'Pseudococcidae'] }), 'Mealybugs');
});

test('yaygın adla (common_names) eşleşir; genel ve ilgisiz adlar eşleşmez', () => {
  assert.strictEqual(diseaseOf('X', { common_names: ['Gray mold'] }), 'Gray mold');
  for (const n of ['Fungi', 'Insecta', 'Agromyzidae', 'water deficiency', 'sunburn']) assert.strictEqual(diseaseOf(n), null);
  assert.strictEqual(diseaseOf('Fungi', { common_names: null, classification: null, cause: null }), null);
});
