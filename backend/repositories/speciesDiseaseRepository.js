const pool = require('../config/db');

async function findAllSpeciesDiseases() {
  const query = `
    SELECT
      sd.species_id,
      s.common_name AS species_name,
      sd.disease_id,
      d.name AS disease_name
    FROM species_diseases sd
    LEFT JOIN species s ON s.id = sd.species_id
    LEFT JOIN diseases d ON d.id = sd.disease_id
    ORDER BY sd.species_id ASC, sd.disease_id ASC
  `;
  const { rows } = await pool.query(query);
  return rows;
}

async function findDiseasesBySpeciesId(speciesId) {
  const query = `
    SELECT
      sd.species_id,
      sd.disease_id,
      d.name AS disease_name,
      d.symptoms,
      d.treatment
    FROM species_diseases sd
    INNER JOIN diseases d ON d.id = sd.disease_id
    WHERE sd.species_id = $1
    ORDER BY d.id ASC
  `;
  const { rows } = await pool.query(query, [speciesId]);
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
  createSpeciesDisease,
  deleteSpeciesDisease,
};