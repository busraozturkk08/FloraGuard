const pool = require('../config/db');

async function findAllWateringLogs() {
  const query = `
    SELECT
      id,
      user_plant_id,
      watered_at,
      amount_ml,
      note
    FROM watering_logs
    ORDER BY watered_at DESC, id DESC
  `;
  const { rows } = await pool.query(query);
  return rows;
}

async function findWateringLogById(id) {
  const query = `
    SELECT
      id,
      user_plant_id,
      watered_at,
      amount_ml,
      note
    FROM watering_logs
    WHERE id = $1
  `;
  const { rows } = await pool.query(query, [id]);
  return rows[0] || null;
}

async function createWateringLog({ user_plant_id, watered_at, amount_ml, note }) {
  const query = `
    INSERT INTO watering_logs (
      user_plant_id,
      watered_at,
      amount_ml,
      note
    )
    VALUES ($1, COALESCE($2, NOW()), $3, $4)
    RETURNING
      id,
      user_plant_id,
      watered_at,
      amount_ml,
      note
  `;
  const values = [
    user_plant_id,
    watered_at || null,
    amount_ml,
    note || null,
  ];
  const { rows } = await pool.query(query, values);
  return rows[0];
}

module.exports = {
  findAllWateringLogs,
  findWateringLogById,
  createWateringLog,
};