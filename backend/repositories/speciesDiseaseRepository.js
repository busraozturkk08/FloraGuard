const pool = require('../config/db');

async function findAllSpeciesDiseases() {
  const query = `
    SELECT
      species_id,
      species_name,
      disease_id,
      disease_name,
      risk_min_humidity,
      risk_max_humidity,
      risk_min_temp_c,
      risk_max_temp_c
    FROM v_species_diseases
    ORDER BY species_id ASC, disease_id ASC
  `;
  const { rows } = await pool.query(query);
  return rows;
}

async function findDiseasesBySpeciesId(speciesId) {
  const query = `
    SELECT
      vsd.species_id,
      vsd.species_name,
      vsd.disease_id,
      vsd.disease_name,
      vsd.risk_min_humidity,
      vsd.risk_max_humidity,
      vsd.risk_min_temp_c,
      vsd.risk_max_temp_c,
      d.symptoms,
      d.treatment
    FROM v_species_diseases vsd
    JOIN diseases d ON d.id = vsd.disease_id
    WHERE vsd.species_id = $1
    ORDER BY vsd.disease_id ASC
  `;
  const { rows } = await pool.query(query, [speciesId]);
  return rows;
}

async function evaluateDiseaseRisksBySpeciesId(speciesId, temp, humidity) {
  const query = `
    SELECT
      vsd.species_id,
      vsd.species_name,
      vsd.disease_id,
      vsd.disease_name,
      vsd.risk_min_humidity,
      vsd.risk_max_humidity,
      vsd.risk_min_temp_c,
      vsd.risk_max_temp_c,
      fn_disease_risk(vsd.disease_id, $2, $3) AS is_risky
    FROM v_species_diseases vsd
    WHERE vsd.species_id = $1
    ORDER BY vsd.disease_id ASC
  `;
  const { rows } = await pool.query(query, [speciesId, temp, humidity]);
  return rows;
}

async function createSpeciesDisease({ species_id, disease_id }) {
  const query = `
    INSERT INTO species_diseases (species_id, disease_id)
    VALUES ($1, $2)
    ON CONFLICT (species_id, disease_id) DO NOTHING
    RETURNING species_id, disease_id
  `;
  const { rows } = await pool.query(query, [species_id, disease_id]);
  return rows[0] || { species_id, disease_id, already_existed: true };
}

async function deleteSpeciesDisease({ species_id, disease_id }) {
  const query = `
    DELETE FROM species_diseases
    WHERE species_id = $1 AND disease_id = $2
    RETURNING species_id, disease_id
  `;
  const { rows } = await pool.query(query, [species_id, disease_id]);
  return rows[0] || null;
}

module.exports = {
  findAllSpeciesDiseases,
  findDiseasesBySpeciesId,
  evaluateDiseaseRisksBySpeciesId,
  createSpeciesDisease,
  deleteSpeciesDisease,
};