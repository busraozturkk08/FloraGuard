// Plant.id sonuçlarını FloraGuard veritabanıyla eşleştirme (veritabanından bağımsız, test edilebilir).
//
// Tür eşleştirme (N-01, N-02) — Ekim kararı: sadece bizim 50 türlük listemizle eşleştir,
// listede yoksa "tanınamadı" (not_recognized). Yeni tür veritabanına EKLENMEZ.
//   Bizim listede üç çeşit kayıt var:
//     1) Tam bilimsel ad   : "Monstera deliciosa"  -> Plant.id adıyla birebir eşleşmeli
//     2) Sadece cins adı   : "Phalaenopsis", "Rosa" -> Plant.id'nin cinsi (genus) eşleşmeli
//     3) Familya adı       : "Cactaceae"            -> Plant.id'nin familyası (family) eşleşmeli
//   Öncelik: tam ad (veya Plant.id'nin verdiği eski adlar/synonyms) > cins > familya. Plant.id önerileri olasılık sırasıyla denenir; ilk eşleşen kazanır.
//
// Hastalık eşleştirme (D-03, D-04): Plant.id'nin yaygın ya da bilimsel hastalık adı -> diseases.external_api_name
//   Bilimsel adların karşılıkları diseaseTaxa.js dosyasındadır.
//
// Düşük olasılık (D-05, N-04): eşleşen önerinin olasılığı 0.30'un altındaysa "emin değilim" denir.

const DISEASE_TAXA = require('./diseaseTaxa');

const LOW_CONFIDENCE_THRESHOLD = 0.3;
const HEALTHY_THRESHOLD = 0.5;

// "Fragaria × ananassa", "Fragaria x ananassa" ve "Fragaria ananassa" aynı kabul edilir.
function normalizeName(name) {
  return String(name || '')
    .toLowerCase()
    .replace(/\s+[×x]\s+/g, ' ')
    .replace(/×/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

const TAXA_BY_NAME = new Map(
  Object.entries(DISEASE_TAXA).map(([name, taxa]) => [normalizeName(name), taxa.map(normalizeName)])
);

function genusOf(suggestion) {
  const fromTaxonomy = suggestion?.details?.taxonomy?.genus;
  if (fromTaxonomy) return normalizeName(fromTaxonomy);
  return normalizeName(suggestion?.name).split(' ')[0] || '';
}

function familyOf(suggestion) {
  return normalizeName(suggestion?.details?.taxonomy?.family);
}

function toProbability(value) {
  const n = Number(value);
  return Number.isFinite(n) ? Math.round(n * 1000) / 1000 : null;
}

// speciesRows: [{ id, common_name, scientific_name }]
function buildSpeciesIndex(speciesRows) {
  const exact = new Map();
  const genusOnly = new Map();
  const family = new Map();
  for (const row of speciesRows) {
    const name = normalizeName(row.scientific_name);
    if (!name) continue;
    if (name.includes(' ')) exact.set(name, row);
    else if (name.endsWith('aceae')) family.set(name, row);
    else genusOnly.set(name, row);
  }
  return { exact, genusOnly, family };
}

function matchSpecies(suggestions, speciesRows) {
  const index = buildSpeciesIndex(speciesRows);
  for (const suggestion of suggestions || []) {
    const name = normalizeName(suggestion.name);
    let row = index.exact.get(name);
    let level = 'species';
    if (!row) {
      // Güncel ad farklıysa eski adlarla dene (ör. Dracaena trifasciata = Sansevieria trifasciata)
      const synonyms = suggestion?.details?.synonyms || [];
      for (const synonym of synonyms) {
        row = index.exact.get(normalizeName(synonym));
        if (row) break;
      }
    }
    if (!row) {
      row = index.genusOnly.get(genusOf(suggestion));
      level = 'genus';
    }
    if (!row && familyOf(suggestion)) {
      row = index.family.get(familyOf(suggestion));
      level = 'family';
    }
    if (row) {
      return { row, suggestion, level, probability: toProbability(suggestion.probability) };
    }
  }
  return null;
}

// diseaseRows: [{ id, name, external_api_name }]
function buildDiseaseIndex(diseaseRows) {
  const byName = new Map();
  const byTaxon = new Map();
  for (const row of diseaseRows) {
    if (!row.external_api_name) continue;
    byName.set(normalizeName(row.external_api_name), row);
    for (const taxon of TAXA_BY_NAME.get(normalizeName(row.external_api_name)) || []) byTaxon.set(taxon, row);
  }
  return { byName, byTaxon };
}

// Tek bir Plant.id önerisini hastalığımızla eşleştirir. Sıra: yaygın ad > bilimsel ad.
// Bilimsel adda özelden genele gidilir; ör. Phytophthora da Peronosporaceae familyasındandır
// ama mildiyö değil kök çürümesi etkenidir, bu yüzden cins familyadan önce denenir.
function findDiseaseRow(suggestion, index) {
  const asList = (v) => (Array.isArray(v) ? v : v ? [v] : []).filter((x) => typeof x === 'string').map(normalizeName);
  const details = suggestion?.details || {};
  const name = normalizeName(suggestion?.name);

  for (const common of [name, ...asList(details.common_names)]) {
    if (index.byName.has(common)) return index.byName.get(common);
  }
  // classification genelden özele sıralı gelir, ters çevrilir
  for (const term of [name, ...asList(details.cause), ...asList(details.classification).reverse()]) {
    const row = index.byTaxon.get(term) || index.byTaxon.get(term.split(' ')[0]);
    if (row) return row;
  }
  return null;
}

function matchDisease(suggestions, diseaseRows) {
  const index = buildDiseaseIndex(diseaseRows);
  for (const suggestion of suggestions || []) {
    const row = findDiseaseRow(suggestion, index);
    if (row) {
      return { row, suggestion, probability: toProbability(suggestion.probability) };
    }
  }
  return null;
}

// Kullanıcıya gösterilen aday adı: bildiğimiz hastalıksa "Külleme (Erysiphaceae)"
function diseaseCandidates(suggestions, diseaseRows) {
  const index = buildDiseaseIndex(diseaseRows);
  return topCandidates(suggestions).map((candidate, i) => {
    const row = findDiseaseRow(suggestions[i], index);
    return row ? { ...candidate, name: `${row.name} (${candidate.name})` } : candidate;
  });
}

function topCandidates(suggestions, limit = 3) {
  return (suggestions || []).slice(0, limit).map((s) => ({
    name: s.name,
    probability: toProbability(s.probability),
  }));
}

// Plant.id tanıma cevabı -> Büşra'nın backend'inin beklediği biçim
// (status: identified | not_recognized, confidence, species_id)
function buildIdentificationResult(plantIdResult, speciesRows) {
  const result = plantIdResult?.result || {};
  const suggestions = result.classification?.suggestions || [];
  const isPlant = result.is_plant;
  const candidates = topCandidates(suggestions);

  if (isPlant && isPlant.binary === false) {
    return {
      status: 'not_recognized',
      confidence: toProbability(isPlant.probability),
      species_id: null,
      low_confidence: true,
      message: 'Fotoğrafta bir bitki tespit edilemedi. Bitkinin tamamını net gösteren bir fotoğraf deneyin.',
      candidates,
    };
  }

  const match = matchSpecies(suggestions, speciesRows);
  if (!match) {
    return {
      status: 'not_recognized',
      confidence: candidates[0]?.probability ?? null,
      species_id: null,
      low_confidence: true,
      message: 'Bu bitki türü sistemimizdeki listede bulunamadı.',
      candidates,
    };
  }

  const low = match.probability !== null && match.probability < LOW_CONFIDENCE_THRESHOLD;
  return {
    status: 'identified',
    confidence: match.probability,
    species_id: match.row.id,
    species_name: match.row.common_name,
    scientific_name: match.suggestion.name,
    match_level: match.level,
    low_confidence: low,
    message: low
      ? `Sistem emin değil: en olası tür ${match.row.common_name} (%${Math.round(match.probability * 100)}).`
      : `Tür: ${match.row.common_name} (%${Math.round(match.probability * 100)}).`,
    candidates,
  };
}

// Plant.id sağlık cevabı -> (status: diagnosed | healthy | not_recognized, confidence, disease_id)
function buildDiagnosisResult(plantIdResult, diseaseRows) {
  const result = plantIdResult?.result || {};
  const suggestions = result.disease?.suggestions || [];
  const isHealthy = result.is_healthy || {};
  const healthyProbability = toProbability(isHealthy.probability);
  const candidates = diseaseCandidates(suggestions, diseaseRows);

  const healthy =
    isHealthy.binary === true ||
    (isHealthy.binary === undefined && healthyProbability !== null && healthyProbability >= HEALTHY_THRESHOLD);
  if (healthy) {
    return {
      status: 'healthy',
      confidence: healthyProbability,
      disease_id: null,
      low_confidence: false,
      message: 'Bitki sağlıklı görünüyor.',
      candidates,
    };
  }

  const match = matchDisease(suggestions, diseaseRows);
  if (!match) {
    return {
      status: 'not_recognized',
      confidence: candidates[0]?.probability ?? null,
      disease_id: null,
      low_confidence: true,
      message: 'Fotoğraftaki sorun sistemimizdeki hastalıklarla eşleşmedi. Belirtiyle teşhisi deneyin.',
      candidates,
    };
  }

  const low = match.probability !== null && match.probability < LOW_CONFIDENCE_THRESHOLD;
  return {
    status: 'diagnosed',
    confidence: match.probability,
    disease_id: match.row.id,
    disease_name: match.row.name,
    external_name: match.suggestion.name,
    low_confidence: low,
    message: low
      ? `Sistem emin değil: en olası hastalık ${match.row.name} (%${Math.round(match.probability * 100)}). Bu sonuç bir tahmindir.`
      : `En olası hastalık: ${match.row.name} (%${Math.round(match.probability * 100)}). Bu sonuç bir tahmindir.`,
    candidates,
  };
}

module.exports = {
  normalizeName,
  matchSpecies,
  matchDisease,
  buildIdentificationResult,
  buildDiagnosisResult,
  LOW_CONFIDENCE_THRESHOLD,
};
