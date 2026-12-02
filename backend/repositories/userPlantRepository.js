const pool = require('../config/db');

async function findAllUserPlants() {
  const query = `
    SELECT
      id,
      location_id,
      species_id,
      nickname,
      planted_at,
      last_watered_at,
      is_active,
      created_at
    FROM user_plants
    ORDER BY id ASC
  `;
  const { rows } = await pool.query(query);
  return rows;
}

async function findUserPlantById(id) {
  const query = `
    SELECT
      id,
      location_id,
      species_id,
      nickname,
      planted_at,
      last_watered_at,
      is_active,
      created_at
    FROM user_plants
    WHERE id = $1
  `;
  const { rows } = await pool.query(query, [id]);
  return rows[0] || null;
}

async function createUserPlant({ location_id, species_id, nickname, planted_at, last_watered_at, is_active }) {
  const query = `
    INSERT INTO user_plants (
      location_id,
      species_id,
      nickname,
      planted_at,
      last_watered_at,
      is_active
    )
    VALUES ($1, $2, $3, $4, $5, $6)
    RETURNING
      id,
      location_id,
      species_id,
      nickname,
      planted_at,
      last_watered_at,
      is_active,
      created_at
  `;
  const values = [
    location_id,
    species_id,
    nickname,
    planted_at || null,
    last_watered_at || null,
    is_active !== undefined ? is_active : true,
  ];
  const { rows } = await pool.query(query, values);
  return rows[0];
}

module.exports = {
  findAllUserPlants,
  findUserPlantById,
  createUserPlant,
};