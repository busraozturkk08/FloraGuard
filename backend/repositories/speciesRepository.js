const pool = require('../config/db');

async function findAllSpecies() {
  const query = `
    SELECT
      id,
      common_name,
      scientific_name,
      watering_interval_days,
      light_need,
      min_temp_c,
      care_notes,
      soil_type,
      habitat
    FROM species
    ORDER BY id ASC
  `;
  const { rows } = await pool.query(query);
  return rows;
}

async function findSpeciesById(id) {
  const query = `
    SELECT
      id,
      common_name,
      scientific_name,
      watering_interval_days,
      light_need,
      min_temp_c,
      care_notes,
      soil_type,
      habitat
    FROM species
    WHERE id = $1
  `;
  const { rows } = await pool.query(query, [id]);
  return rows[0] || null;
}

module.exports = {
  findAllSpecies,
  findSpeciesById,
};