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
      habitat,
      needs_review,
      image_path,
      image_credit,
      image_source_url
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
      habitat,
      needs_review,
      image_path,
      image_credit,
      image_source_url
    FROM species
    WHERE id = $1
  `;
  const { rows } = await pool.query(query, [id]);
  return rows[0] || null;
}

async function findSpeciesByScientificName(scientificName) {
  const { rows } = await pool.query('SELECT * FROM species WHERE LOWER(scientific_name) = LOWER($1)', [scientificName]);
  return rows[0] || null;
}

async function findSpeciesByCommonName(commonName) {
  const { rows } = await pool.query('SELECT * FROM species WHERE LOWER(common_name) = LOWER($1)', [commonName]);
  return rows[0] || null;
}

// Bu alanlar SPECIES_COLUMNS içinde değildir: istek gövdesinden değil, yalnızca kodun kendisinden gelir
const INTERNAL_COLUMNS = ['needs_review', 'image_path', 'image_credit', 'image_source_url'];

async function createSpecies(fields) {
  const columns = [...SPECIES_COLUMNS, ...INTERNAL_COLUMNS].filter((c) => fields[c] !== undefined);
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

async function setImageIfMissing(id, { image_path, image_credit, image_source_url }) {
  const { rows } = await pool.query(
    `UPDATE species SET image_path = $2, image_credit = $3, image_source_url = $4
     WHERE id = $1 AND image_path IS NULL
     RETURNING *`,
    [id, image_path, image_credit, image_source_url]
  );
  return rows[0] || null;
}

async function markReviewed(id) {
  const { rows } = await pool.query('UPDATE species SET needs_review = FALSE WHERE id = $1 RETURNING *', [id]);
  return rows[0] || null;
}

module.exports = {
  setImageIfMissing,
  markReviewed,
  findAllSpecies,
  findSpeciesById,
  findSpeciesByScientificName,
  findSpeciesByCommonName,
  createSpecies,
  updateSpecies,
  SPECIES_COLUMNS,
};