const pool = require('../config/db');

async function findAllLocations() {
  const query = `
    SELECT
      id,
      user_id,
      name,
      location_type,
      city,
      created_at
    FROM locations
    ORDER BY id ASC
  `;
  const { rows } = await pool.query(query);
  return rows;
}

async function findLocationsByUserId(userId) {
  const query = `
    SELECT
      id,
      user_id,
      name,
      location_type,
      city,
      created_at
    FROM locations
    WHERE user_id = $1
    ORDER BY id ASC
  `;
  const { rows } = await pool.query(query, [userId]);
  return rows;
}

async function findLocationById(id) {
  const query = `
    SELECT
      id,
      user_id,
      name,
      location_type,
      city,
      created_at
    FROM locations
    WHERE id = $1
  `;
  const { rows } = await pool.query(query, [id]);
  return rows[0] || null;
}

async function createLocation({ user_id, name, location_type, city }) {
  const query = `
    INSERT INTO locations (
      user_id,
      name,
      location_type,
      city
    )
    VALUES ($1, $2, $3, $4)
    RETURNING
      id,
      user_id,
      name,
      location_type,
      city,
      created_at
  `;
  const values = [user_id, name, location_type, city];
  const { rows } = await pool.query(query, values);
  return rows[0];
}

module.exports = {
  findAllLocations,
  findLocationsByUserId,
  findLocationById,
  createLocation,
};