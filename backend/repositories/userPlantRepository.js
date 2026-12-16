const pool = require('../config/db');

async function findAllUserPlants() {
  const query = `
    SELECT
      v.user_plant_id AS id,
      v.user_plant_id,
      v.nickname,
      v.species_name,
      v.watering_interval_days,
      v.habitat,
      v.location_name,
      v.location_type,
      v.city,
      v.owner_name,
      v.planted_at,
      v.last_watered_at,
      v.is_active,
      fn_next_watering_date(v.user_plant_id) AS next_watering_date
    FROM v_user_plants_detail v
    ORDER BY v.user_plant_id ASC
  `;
  const { rows } = await pool.query(query);
  return rows;
}

async function findUserPlantById(id) {
  const query = `
    SELECT
      v.user_plant_id AS id,
      v.user_plant_id,
      v.nickname,
      v.species_name,
      v.watering_interval_days,
      v.habitat,
      v.location_name,
      v.location_type,
      v.city,
      v.owner_name,
      v.planted_at,
      v.last_watered_at,
      v.is_active,
      fn_next_watering_date(v.user_plant_id) AS next_watering_date
    FROM v_user_plants_detail v
    WHERE v.user_plant_id = $1
  `;
  const { rows } = await pool.query(query, [id]);
  return rows[0] || null;
}

async function createUserPlant({ location_id, species_id, nickname, planted_at }) {
  const callQuery = `
    CALL sp_add_user_plant($1, $2, $3, $4, NULL)
  `;
  const values = [
    location_id,
    species_id,
    nickname,
    planted_at || null,
  ];
  const { rows } = await pool.query(callQuery, values);
  const newId = rows[0]?.p_new_id;

  if (!newId) {
    return null;
  }

  return findUserPlantById(newId);
}

async function findPlantsNeedingWater(userId) {
  const query = `
    SELECT
      f.user_plant_id AS id,
      f.user_plant_id,
      f.nickname,
      f.next_watering,
      v.species_name,
      v.watering_interval_days,
      v.location_name,
      v.location_type,
      v.habitat,
      v.city,
      v.last_watered_at
    FROM fn_plants_needing_water($1) f
    LEFT JOIN v_user_plants_detail v ON v.user_plant_id = f.user_plant_id
    ORDER BY f.next_watering ASC, f.user_plant_id ASC
  `;
  const { rows } = await pool.query(query, [userId]);
  return rows;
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

async function findUserPlantIdsByUserId(userId) {
  const query = `
    SELECT up.id AS user_plant_id
    FROM user_plants up
    INNER JOIN locations l ON l.id = up.location_id
    WHERE l.user_id = $1
  `;
  const { rows } = await pool.query(query, [userId]);
  return rows.map((row) => Number(row.user_plant_id));
}

async function findLocationOwnerId(locationId) {
  const query = `
    SELECT user_id
    FROM locations
    WHERE id = $1
  `;
  const { rows } = await pool.query(query, [locationId]);
  return rows[0] ? Number(rows[0].user_id) : null;
}

// NULL verilirse bitki, türün varsayılan sulama aralığını kullanır.
async function updateWateringInterval(id, days) {
  const { rowCount } = await pool.query(
    'UPDATE user_plants SET watering_interval_days = $1 WHERE id = $2',
    [days, id]
  );
  return rowCount > 0;
}

module.exports = {
  updateWateringInterval,
  findAllUserPlants,
  findUserPlantById,
  createUserPlant,
  findPlantsNeedingWater,
  findUserPlantOwnerId,
  findUserPlantIdsByUserId,
  findLocationOwnerId,
};