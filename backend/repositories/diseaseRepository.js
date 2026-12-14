const pool = require('../config/db');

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

module.exports = {
  findAllDiseases,
  findDiseaseById,
};
