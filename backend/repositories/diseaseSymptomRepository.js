const pool = require('../config/db');

async function findAll() {
  const { rows } = await pool.query(
    'SELECT disease_id, symptom_id FROM disease_symptoms ORDER BY disease_id, symptom_id'
  );
  return rows;
}

async function create({ disease_id, symptom_id }) {
  await pool.query(
    `INSERT INTO disease_symptoms (disease_id, symptom_id)
     VALUES ($1, $2)
     ON CONFLICT (disease_id, symptom_id) DO NOTHING`,
    [disease_id, symptom_id]
  );
  return { disease_id, symptom_id };
}

async function remove({ disease_id, symptom_id }) {
  const { rows } = await pool.query(
    `DELETE FROM disease_symptoms
     WHERE disease_id = $1 AND symptom_id = $2
     RETURNING disease_id, symptom_id`,
    [disease_id, symptom_id]
  );
  return rows[0] || null;
}

module.exports = { findAll, create, remove };
