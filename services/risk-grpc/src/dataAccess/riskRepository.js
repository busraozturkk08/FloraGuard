// Veri erişim katmanı: Risk Servisi'nin kullandığı sorgular.
const pool = require('./db');

async function findPlantWithSpecies(userPlantId) {
  const { rows } = await pool.query(
    `SELECT up.id AS user_plant_id, up.nickname, s.id AS species_id, s.common_name AS species_name
     FROM user_plants up
     JOIN species s ON s.id = up.species_id
     WHERE up.id = $1`,
    [userPlantId]
  );
  return rows[0] || null;
}

async function findSpecies(speciesId) {
  const { rows } = await pool.query(
    `SELECT id AS species_id, common_name AS species_name
     FROM species
     WHERE id = $1`,
    [speciesId]
  );
  return rows[0] || null;
}

// Türün yatkın olduğu hastalıklar + verilen hava için risk durumu.
// Risk kararı veritabanındaki fn_disease_risk ile verilir (eşikler tek yerde).
async function findSpeciesDiseaseRisks(speciesId, temperatureC, humidity) {
  const { rows } = await pool.query(
    `SELECT disease_id, disease_name,
            risk_min_humidity, risk_max_humidity, risk_min_temp_c, risk_max_temp_c,
            fn_disease_risk(disease_id, $2, $3) AS is_risky
     FROM v_species_diseases
     WHERE species_id = $1
     ORDER BY is_risky DESC, disease_name`,
    [speciesId, temperatureC, humidity]
  );
  return rows;
}

module.exports = { findPlantWithSpecies, findSpecies, findSpeciesDiseaseRisks };
