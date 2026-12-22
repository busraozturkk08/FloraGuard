const pool = require('../config/db');
const { buildUpdate } = require('../utils/updateQuery');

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
      v.photo_path,
      v.species_image_path,
      v.species_image_credit,
      v.species_image_source_url,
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
      up.location_id,
      v.location_name,
      v.location_type,
      v.city,
      v.owner_name,
      v.planted_at,
      v.last_watered_at,
      v.is_active,
      v.photo_path,
      v.species_image_path,
      v.species_image_credit,
      v.species_image_source_url,
      fn_next_watering_date(v.user_plant_id) AS next_watering_date
    FROM v_user_plants_detail v
    JOIN user_plants up ON up.id = v.user_plant_id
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

// Yalnızca gönderilen alanları tek UPDATE ile yazar (hepsi ya da hiçbiri).
// watering_interval_days NULL verilirse bitki, türün varsayılan sulama aralığını kullanır.
async function updateUserPlant(id, fields) {
  const query = buildUpdate('user_plants', ['nickname', 'location_id', 'watering_interval_days'], fields, id);
  if (!query) return false;
  const { rowCount } = await pool.query(query.text, query.values);
  return rowCount > 0;
}

// Fotoğraf yolunu değiştirir ve silinebilmesi için eski yolu döner.
async function replacePhotoPath(id, photoPath) {
  const { rows } = await pool.query(
    `UPDATE user_plants up SET photo_path = $2
     FROM (SELECT id, photo_path FROM user_plants WHERE id = $1 FOR UPDATE) eski
     WHERE up.id = eski.id
     RETURNING eski.photo_path AS old_path`,
    [id, photoPath]
  );
  return rows[0] || null;
}

// Sulama, teşhis, uyarı ve hatırlatma kayıtları ON DELETE CASCADE ile birlikte silinir.
async function deleteUserPlant(id) {
  const { rows } = await pool.query('DELETE FROM user_plants WHERE id = $1 RETURNING id, nickname, photo_path', [id]);
  return rows[0] || null;
}

// Taşıma kontrolü için: hedef konumun sahibi ve tipi
async function findLocationForMove(locationId) {
  const { rows } = await pool.query('SELECT user_id, location_type FROM locations WHERE id = $1', [locationId]);
  return rows[0] || null;
}

module.exports = {
  replacePhotoPath,
  updateUserPlant,
  deleteUserPlant,
  findLocationForMove,
  findAllUserPlants,
  findUserPlantById,
  createUserPlant,
  findPlantsNeedingWater,
  findUserPlantOwnerId,
  findUserPlantIdsByUserId,
  findLocationOwnerId,
};