const pool = require('../config/db');

async function findAllDiagnoses() {
  const query = `
    SELECT
      id,
      user_plant_id,
      disease_id,
      image_path,
      llm_raw_result,
      confidence,
      status,
      source,
      created_at
    FROM diagnoses
    ORDER BY created_at DESC, id DESC
  `;
  const { rows } = await pool.query(query);
  return rows;
}

async function findDiagnosisById(id) {
  const query = `
    SELECT
      id,
      user_plant_id,
      disease_id,
      image_path,
      llm_raw_result,
      confidence,
      status,
      source,
      created_at
    FROM diagnoses
    WHERE id = $1
  `;
  const { rows } = await pool.query(query, [id]);
  return rows[0] || null;
}

async function createDiagnosis({
  user_plant_id,
  disease_id,
  image_path,
  llm_raw_result,
  confidence,
  status,
  source,
}) {
  const query = `
    INSERT INTO diagnoses (
      user_plant_id,
      disease_id,
      image_path,
      llm_raw_result,
      confidence,
      status,
      source
    )
    VALUES ($1, $2, $3, $4::jsonb, $5, $6, $7)
    RETURNING
      id,
      user_plant_id,
      disease_id,
      image_path,
      llm_raw_result,
      confidence,
      status,
      source,
      created_at
  `;
  const values = [
    user_plant_id,
    disease_id || null,
    image_path || null,
    llm_raw_result ? JSON.stringify(llm_raw_result) : null,
    confidence !== undefined && confidence !== null ? confidence : null,
    status || 'not_recognized',
    source || 'photo',
  ];
  const { rows } = await pool.query(query, values);
  return rows[0];
}

module.exports = {
  findAllDiagnoses,
  findDiagnosisById,
  createDiagnosis,
};