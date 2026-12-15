const pool = require('../config/db');
const { buildUpdate } = require('../utils/updateQuery');

const SPECIES_COLUMNS = [
  'common_name',
  'scientific_name',
  'watering_interval_days',
  'light_need',
  'min_temp_c',
  'care_notes',
  'soil_type',
  'habitat',
];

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

async function createSpecies(fields) {
  const columns = SPECIES_COLUMNS.filter((c) => fields[c] !== undefined);
  const placeholders = columns.map((_, i) => `$${i + 1}`).join(', ');
  const query = `
    INSERT INTO species (${columns.join(', ')})
    VALUES (${placeholders})
    RETURNING *
  `;
  const { rows } = await pool.query(query, columns.map((c) => fields[c]));
  return rows[0];
}

async function updateSpecies(id, fields) {
  const q = buildUpdate('species', SPECIES_COLUMNS, fields, id);
  if (!q) return findSpeciesById(id);
  const { rows } = await pool.query(q.text, q.values);
  return rows[0] || null;
}

module.exports = {
  findAllSpecies,
  findSpeciesById,
  createSpecies,
  updateSpecies,
  SPECIES_COLUMNS,
};