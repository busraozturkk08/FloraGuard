// Teşhis iş mantığı testleri: node --test
// Veritabanı gerekmez; satırlar seed verisindeki gerçek eşleşmelerden alınmıştır.

const test = require('node:test');
const assert = require('node:assert');
const {
  toIntArray,
  rankCandidates,
  buildDiagnosisMessage,
  splitTreatmentSteps,
} = require('../src/diagnosisLogic');

// Belirtiler: 1 = beyaz toz tabakası, 3 = sararma ; bitki 3 (Fesleğenim)
const rows = [
  { id: 1, name: 'Külleme', matched: '2', total: '2', species_prone: true, symptoms: 'x', treatment: 'y' },
  { id: 4, name: 'Kök Çürümesi', matched: '1', total: '4', species_prone: false, symptoms: 'x', treatment: 'y' },
  { id: 6, name: 'Pas Hastalığı', matched: '1', total: '2', species_prone: true, symptoms: 'x', treatment: 'y' },
  { id: 8, name: 'Kırmızı Örümcek', matched: '1', total: '2', species_prone: false, symptoms: 'x', treatment: 'y' },
];

test('SOAP girişindeki tekil, çoğul ve hatalı id değerleri temizlenir', () => {
  assert.deepStrictEqual(toIntArray('3'), [3]);
  assert.deepStrictEqual(toIntArray(['1', 3, '3', 'abc', -2]), [1, 3]);
  assert.deepStrictEqual(toIntArray(undefined), []);
});

test('tam eşleşen hastalık ilk sırada, en fazla 3 aday döner (D-01)', () => {
  const ranked = rankCandidates(rows, 2);
  assert.strictEqual(ranked.length, 3);
  assert.strictEqual(ranked[0].diseaseName, 'Külleme');
  assert.strictEqual(ranked[0].score, 1); // 2/(2+2-2)=1, bonusla da en fazla 1
  // Pas: 1/(2+2-1)=0.333 + 0.1 yatkınlık = 0.433 -> Kırmızı Örümcek'in (0.333) önünde
  assert.deepStrictEqual(ranked.map((c) => c.diseaseId), [1, 6, 8]);
  assert.strictEqual(ranked[1].score, 0.433);
});

test('en iyi aday %30 altındaysa sistem emin olmadığını söyler (D-05)', () => {
  const weak = rankCandidates([{ id: 4, name: 'Kök Çürümesi', matched: 1, total: 4, species_prone: false }], 3);
  // 1/(4+3-1) = 0.167
  const result = buildDiagnosisMessage(weak);
  assert.strictEqual(result.lowConfidence, true);
  assert.match(result.message, /emin değil/);
});

test('aday yoksa anlaşılır mesaj döner', () => {
  const result = buildDiagnosisMessage([]);
  assert.strictEqual(result.lowConfidence, true);
  assert.match(result.message, /fotoğrafla teşhisi/);
});

test('tedavi metni adımlara bölünür (D-02)', () => {
  const steps = splitTreatmentSteps(
    'Hasta yaprakları kopar, havalandırmayı artır. Kükürt veya potasyum bikarbonat bazlı fungisit uygula.'
  );
  assert.deepStrictEqual(steps, [
    'Hasta yaprakları kopar, havalandırmayı artır.',
    'Kükürt veya potasyum bikarbonat bazlı fungisit uygula.',
  ]);
});
