// Veri erişim katmanı: Teşhis Servisi'nin kullandığı sorgular.
// Servis kodu SQL bilmez; sadece bu fonksiyonları çağırır (mimari kural 6).
const pool = require('./db');

async function findAllSymptoms() {
  const { rows } = await pool.query(
    `SELECT id, name, body_part
     FROM symptoms
     ORDER BY body_part, name`
  );
  return rows;
}

// Seçilen belirtilerden en az biriyle eşleşen hastalıklar.
// userPlantId verilirse, bitkinin türünün bu hastalığa yatkın olup olmadığı da döner.
async function findCandidateDiseases(symptomIds, userPlantId) {
  const { rows } = await pool.query(
    `WITH secilen AS (
       SELECT DISTINCT unnest($1::int[]) AS symptom_id
     ),
     aday AS (
       SELECT d.id, d.name, d.symptoms, d.treatment,
              COUNT(*) FILTER (WHERE ds.symptom_id IN (SELECT symptom_id FROM secilen)) AS matched,
              COUNT(*) AS total
       FROM diseases d
       JOIN disease_symptoms ds ON ds.disease_id = d.id
       GROUP BY d.id, d.name, d.symptoms, d.treatment
     )
     SELECT a.id, a.name, a.symptoms, a.treatment, a.matched, a.total,
            EXISTS (
              SELECT 1
              FROM user_plants up
              JOIN species_diseases sd ON sd.species_id = up.species_id
              WHERE up.id = $2 AND sd.disease_id = a.id
            ) AS species_prone
     FROM aday a
     WHERE a.matched > 0`,
    [symptomIds, userPlantId ?? null]
  );
  return rows;
}

async function findDiseaseById(diseaseId) {
  const { rows } = await pool.query(
    `SELECT id, name, symptoms, treatment FROM diseases WHERE id = $1`,
    [diseaseId]
  );
  return rows[0] || null;
}

// Belirtiyle yapılan teşhisi geçmişe yazar (D-06). source = 'symptom', fotoğraf yok.
async function createSymptomDiagnosis({ userPlantId, diseaseId, confidence, symptomIds }) {
  const { rows } = await pool.query(
    `INSERT INTO diagnoses (user_plant_id, disease_id, image_path, llm_raw_result, confidence, status, source)
     VALUES ($1, $2, NULL, $3, $4, $5, 'symptom')
     RETURNING id, status`,
    [
      userPlantId,
      diseaseId,
      JSON.stringify({ method: 'symptom', symptom_ids: symptomIds }),
      confidence,
      diseaseId ? 'diagnosed' : 'not_recognized',
    ]
  );
  return rows[0];
}

// Bir bitkinin fotoğraflı ve belirtili tüm teşhisleri (yeniden eskiye).
async function findHistoryByUserPlant(userPlantId) {
  const { rows } = await pool.query(
    `SELECT dg.id, dg.disease_id, d.name AS disease_name, dg.confidence,
            dg.status, dg.source, dg.created_at
     FROM diagnoses dg
     LEFT JOIN diseases d ON d.id = dg.disease_id
     WHERE dg.user_plant_id = $1
     ORDER BY dg.created_at DESC, dg.id DESC`,
    [userPlantId]
  );
  return rows;
}

module.exports = {
  findAllSymptoms,
  findCandidateDiseases,
  findDiseaseById,
  createSymptomDiagnosis,
  findHistoryByUserPlant,
};
