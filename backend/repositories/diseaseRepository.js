const pool = require('../config/db');
const { buildUpdate } = require('../utils/updateQuery');

const DISEASE_COLUMNS = [
  'name',
  'external_api_name',
  'symptoms',
  'treatment',
  'risk_min_humidity',
  'risk_max_humidity',
  'risk_min_temp_c',
  'risk_max_temp_c',
];

async function findAllDiseases() {
  const query = `
    SELECT
      id,
      name,
      external_api_name,
      symptoms,
      treatment,
      risk_min_humidity,
      risk_max_humidity,
      risk_min_temp_c,
      risk_max_temp_c
    FROM diseases
    ORDER BY id ASC
  `;
  const { rows } = await pool.query(query);
  return rows;
}

async function findDiseaseById(id) {
  const query = `
    SELECT
      id,
      name,
      external_api_name,
      symptoms,
      treatment,
      risk_min_humidity,
      risk_max_humidity,
      risk_min_temp_c,
      risk_max_temp_c
    FROM diseases
    WHERE id = $1
  `;
  const { rows } = await pool.query(query, [id]);
  return rows[0] || null;
}

async function createDisease(fields) {
  const columns = DISEASE_COLUMNS.filter((c) => fields[c] !== undefined);
  const placeholders = columns.map((_, i) => `$${i + 1}`).join(', ');
  const query = `
    INSERT INTO diseases (${columns.join(', ')})
    VALUES (${placeholders})
    RETURNING *
  `;
  const { rows } = await pool.query(query, columns.map((c) => fields[c]));
  return rows[0];
}

async function updateDisease(id, fields) {
  const q = buildUpdate('diseases', DISEASE_COLUMNS, fields, id);
  if (!q) return findDiseaseById(id);
  const { rows } = await pool.query(q.text, q.values);
  return rows[0] || null;
}

async function deleteDisease(id) {
  const { rows } = await pool.query('DELETE FROM diseases WHERE id = $1 RETURNING id, name', [id]);
  return rows[0] || null;
}

module.exports = {
  findAllDiseases,
  findDiseaseById,
  createDisease,
  updateDisease,
  deleteDisease,
  DISEASE_COLUMNS,
};
