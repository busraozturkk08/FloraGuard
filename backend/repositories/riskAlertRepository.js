const pool = require('../config/db');

async function findAllAlerts() {
  const query = `
    SELECT
      id,
      user_plant_id,
      disease_id,
      weather_snapshot_id,
      message,
      is_read,
      created_at
    FROM risk_alerts
    ORDER BY created_at DESC, id DESC
  `;
  const { rows } = await pool.query(query);
  return rows;
}

async function findAlertById(id) {
  const query = `
    SELECT
      id,
      user_plant_id,
      disease_id,
      weather_snapshot_id,
      message,
      is_read,
      created_at
    FROM risk_alerts
    WHERE id = $1
  `;
  const { rows } = await pool.query(query, [id]);
  return rows[0] || null;
}

async function markAlertAsRead(id) {
  const query = `
    UPDATE risk_alerts
    SET is_read = true
    WHERE id = $1
    RETURNING
      id,
      user_plant_id,
      disease_id,
      weather_snapshot_id,
      message,
      is_read,
      created_at
  `;
  const { rows } = await pool.query(query, [id]);
  return rows[0] || null;
}

module.exports = {
  findAllAlerts,
  findAlertById,
  markAlertAsRead,
};