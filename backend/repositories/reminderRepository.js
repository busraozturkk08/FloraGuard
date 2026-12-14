const pool = require('../config/db');

async function findAllReminders() {
  const query = `
    SELECT
      id,
      user_plant_id,
      reminder_type,
      remind_date,
      message,
      is_sent,
      created_at
    FROM reminders
    ORDER BY remind_date ASC, id DESC
  `;
  const { rows } = await pool.query(query);
  return rows;
}

async function findReminderById(id) {
  const query = `
    SELECT
      id,
      user_plant_id,
      reminder_type,
      remind_date,
      message,
      is_sent,
      created_at
    FROM reminders
    WHERE id = $1
  `;
  const { rows } = await pool.query(query, [id]);
  return rows[0] || null;
}

async function createReminder({ user_plant_id, reminder_type, remind_date, message }) {
  const query = `
    INSERT INTO reminders (
      user_plant_id,
      reminder_type,
      remind_date,
      message
    )
    VALUES ($1, $2, $3, $4)
    RETURNING
      id,
      user_plant_id,
      reminder_type,
      remind_date,
      message,
      is_sent,
      created_at
  `;
  const { rows } = await pool.query(query, [user_plant_id, reminder_type, remind_date, message]);
  return rows[0];
}

async function markReminderAsSent(id) {
  const query = `
    UPDATE reminders
    SET is_sent = TRUE
    WHERE id = $1
    RETURNING
      id,
      user_plant_id,
      reminder_type,
      remind_date,
      message,
      is_sent,
      created_at
  `;
  const { rows } = await pool.query(query, [id]);
  return rows[0] || null;
}

module.exports = {
  findAllReminders,
  findReminderById,
  createReminder,
  markReminderAsSent,
};