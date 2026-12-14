const pool = require('../config/db');

async function findAllIdentifications() {
  const query = `
    SELECT
      id,
      user_id,
      species_id,
      image_path,
      llm_raw_result,
      confidence,
      status,
      created_at
    FROM plant_identifications
    ORDER BY created_at DESC, id DESC
  `;
  const { rows } = await pool.query(query);
  return rows;
}

async function findIdentificationById(id) {
  const query = `
    SELECT
      id,
      user_id,
      species_id,
      image_path,
      llm_raw_result,
      confidence,
      status,
      created_at
    FROM plant_identifications
    WHERE id = $1
  `;
  const { rows } = await pool.query(query, [id]);
  return rows[0] || null;
}

async function createIdentification({
  user_id,
  species_id,
  image_path,
  llm_raw_result,
  confidence,
  status,
}) {
  const query = `
    INSERT INTO plant_identifications (
      user_id,
      species_id,
      image_path,
      llm_raw_result,
      confidence,
      status
    )
    VALUES ($1, $2, $3, $4::jsonb, $5, $6)
    RETURNING
      id,
      user_id,
      species_id,
      image_path,
      llm_raw_result,
      confidence,
      status,
      created_at
  `;
  const values = [
    user_id,
    species_id || null,
    image_path,
    llm_raw_result ? JSON.stringify(llm_raw_result) : null,
    confidence !== undefined && confidence !== null ? confidence : null,
    status || 'not_recognized',
  ];
  const { rows } = await pool.query(query, values);
  return rows[0];
}

module.exports = {
  findAllIdentifications,
  findIdentificationById,
  createIdentification,
};