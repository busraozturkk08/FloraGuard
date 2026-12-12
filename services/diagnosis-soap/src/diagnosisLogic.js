// Teşhis Servisi iş mantığı (veritabanından bağımsız, tek başına test edilebilir).
//
// Puanlama: Jaccard benzerliği
//   puan = eşleşen belirti / (hastalığın belirti sayısı + seçilen belirti sayısı - eşleşen)
//   Örn. kullanıcı 2 belirti seçti, Külleme'nin 2 belirtisinin ikisi de seçili -> 2 / (2+2-2) = 1.0
//   Seçilmeyen belirtileri olan ya da kullanıcının fazladan belirti seçtiği hastalıkların puanı düşer.
// Tür yatkınlığı (D-08): Bitkinin türü bu hastalığa yatkınsa puana +0.10 eklenir (en fazla 1.0).
// D-05: En iyi aday 0.30'un altındaysa sistem emin olmadığını söyler.

const SPECIES_PRONE_BONUS = 0.1;
const LOW_CONFIDENCE_THRESHOLD = 0.3;
const MAX_CANDIDATES = 3;

function toIntArray(value) {
  const list = Array.isArray(value) ? value : value === undefined || value === null ? [] : [value];
  const ids = list.map((v) => Number(v)).filter((n) => Number.isInteger(n) && n > 0);
  return [...new Set(ids)];
}

function round3(value) {
  return Math.round(value * 1000) / 1000;
}

// rows: [{ id, name, matched, total, species_prone, symptoms, treatment }]
function rankCandidates(rows, selectedCount) {
  return rows
    .map((row) => {
      const matched = Number(row.matched);
      const total = Number(row.total);
      const jaccard = matched / (total + selectedCount - matched);
      const prone = Boolean(row.species_prone);
      const score = Math.min(1, jaccard + (prone ? SPECIES_PRONE_BONUS : 0));
      return {
        diseaseId: Number(row.id),
        diseaseName: row.name,
        score: round3(score),
        matchedSymptoms: matched,
        totalSymptoms: total,
        speciesProne: prone,
        description: row.symptoms,
        treatment: row.treatment,
      };
    })
    .sort(
      (a, b) =>
        b.score - a.score ||
        b.matchedSymptoms - a.matchedSymptoms ||
        a.diseaseName.localeCompare(b.diseaseName, 'tr')
    )
    .slice(0, MAX_CANDIDATES);
}

function buildDiagnosisMessage(candidates) {
  if (candidates.length === 0) {
    return {
      lowConfidence: true,
      message: 'Seçilen belirtilerle eşleşen bir hastalık bulunamadı. Daha fazla belirti seçin ya da fotoğrafla teşhisi deneyin.',
    };
  }
  const best = candidates[0];
  if (best.score < LOW_CONFIDENCE_THRESHOLD) {
    return {
      lowConfidence: true,
      message: `Sistem emin değil: en olası hastalık ${best.diseaseName} (%${Math.round(best.score * 100)}). Bu sonuç bir tahmindir, kesin teşhis değildir.`,
    };
  }
  return {
    lowConfidence: false,
    message: `En olası hastalık: ${best.diseaseName} (%${Math.round(best.score * 100)}). Bu sonuç bir tahmindir, kesin teşhis değildir.`,
  };
}

// D-02: Tedavi metnini cümlelere bölerek adım adım çözüm üretir.
function splitTreatmentSteps(treatment) {
  return String(treatment || '')
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

module.exports = {
  toIntArray,
  rankCandidates,
  buildDiagnosisMessage,
  splitTreatmentSteps,
  LOW_CONFIDENCE_THRESHOLD,
};
