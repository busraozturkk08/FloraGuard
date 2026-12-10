// Risk iş mantığı testleri: node --test
// Satırlar seed verisinden: Nane (tür 41) -> Külleme, Pas Hastalığı, Yaprak Lekesi

const test = require('node:test');
const assert = require('node:assert');
const { conditionText, preventionAdvice, buildRiskResponse, validateWeather } = require('../src/riskLogic');

const plant = { user_plant_id: 3, nickname: 'Fesleğenim', species_id: 41, species_name: 'Nane' };
const rows = [
  { disease_id: 6, disease_name: 'Pas Hastalığı', risk_min_humidity: 80, risk_max_humidity: 100, risk_min_temp_c: 15, risk_max_temp_c: 25, is_risky: true },
  { disease_id: 1, disease_name: 'Külleme', risk_min_humidity: 40, risk_max_humidity: 80, risk_min_temp_c: 15, risk_max_temp_c: 28, is_risky: false },
];

test('koşul metni NULL sınırları doğru gösterir', () => {
  assert.strictEqual(conditionText(rows[0]), 'nem %80-100, sıcaklık 15-25°C');
  assert.strictEqual(
    conditionText({ risk_min_humidity: null, risk_max_humidity: 50, risk_min_temp_c: 27, risk_max_temp_c: null }),
    'nem %50 ve altı, sıcaklık 27°C ve üstü'
  );
  assert.strictEqual(
    conditionText({ risk_min_humidity: null, risk_max_humidity: null, risk_min_temp_c: null, risk_max_temp_c: null }),
    'tanımlı hava koşulu yok'
  );
});

test('nem seven hastalık için "yaprakları ıslatmayın" önerilir (R-03)', () => {
  assert.match(preventionAdvice(rows[0]), /ıslatmayın/);
  assert.match(preventionAdvice({ risk_min_humidity: 0, risk_max_humidity: 50 }), /nemini artırın/);
});

test('uyarı bitkiyi ve hastalığı açıkça söyler, risksizlerde mesaj boştur (R-04)', () => {
  const res = buildRiskResponse(plant, rows, 20, 90);
  assert.strictEqual(res.risky_count, 1);
  assert.strictEqual(res.user_plant_id, 3);
  assert.match(res.risks[0].message, /^Fesleğenim: nem %90 ve sıcaklık 20°C, Pas Hastalığı riski var\./);
  assert.strictEqual(res.risks[1].message, '');
});

test('tür sorgusunda bitki alanları boş/0 döner', () => {
  const res = buildRiskResponse({ species_id: 41, species_name: 'Nane' }, rows, 20.5, 60);
  assert.strictEqual(res.user_plant_id, 0);
  assert.strictEqual(res.plant_nickname, '');
  assert.match(res.risks[0].message, /^Nane: nem %60 ve sıcaklık 20\.5°C/);
});

test('geçersiz hava değerleri reddedilir', () => {
  assert.strictEqual(validateWeather(20, 50), null);
  assert.match(validateWeather(NaN, 50), /Sıcaklık/);
  assert.match(validateWeather(20, 120), /Nem/);
});
