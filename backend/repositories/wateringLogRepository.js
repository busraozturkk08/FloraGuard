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

async function createWateringLog({ user_plant_id, amount_ml, note }) {
  const callQuery = `
    CALL sp_log_watering($1, $2, $3)
  `;
  const values = [
    user_plant_id,
    amount_ml,
    note || null,
  ];
  await pool.query(callQuery, values);

  const latestQuery = `
    SELECT
      id,
      user_plant_id,
      watered_at,
      amount_ml,
      note
    FROM watering_logs
    WHERE user_plant_id = $1
    ORDER BY id DESC
    LIMIT 1
  `;
  const { rows } = await pool.query(latestQuery, [user_plant_id]);
  return rows[0] || null;
}

async function findWateringSummaryByPlantId(userPlantId) {
  const query = `
    SELECT
      user_plant_id,
      nickname,
      watering_count,
      total_amount_ml,
      last_watering
    FROM v_watering_summary
    WHERE user_plant_id = $1
  `;
  const { rows } = await pool.query(query, [userPlantId]);
  return rows[0] || null;
}

async function findUserPlantOwnerId(userPlantId) {
  const query = `
    SELECT l.user_id
    FROM user_plants up
    INNER JOIN locations l ON l.id = up.location_id
    WHERE up.id = $1
  `;
  const { rows } = await pool.query(query, [userPlantId]);
  return rows[0] ? Number(rows[0].user_id) : null;
}

module.exports = {
  findAllWateringLogs,
  findWateringLogById,
  createWateringLog,
  findWateringSummaryByPlantId,
  findUserPlantOwnerId,
};