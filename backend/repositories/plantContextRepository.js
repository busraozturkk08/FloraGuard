const pool = require('../config/db');

// Bir bitkinin sahibi, şehri ve konum tipi (yetki kontrolü ve hava sorgusu için)
async function findPlantContext(userPlantId) {
  const query = `
    SELECT
      up.id AS user_plant_id,
      up.nickname,
      l.user_id,
      l.city,
      l.location_type
    FROM user_plants up
    INNER JOIN locations l ON l.id = up.location_id
    WHERE up.id = $1
  `;
  const { rows } = await pool.query(query, [userPlantId]);
  return rows[0] || null;
}

// Kullanıcıların kayıtlı tüm şehirleri (locations tablosundaki yazımıyla)
async function findDistinctCities() {
  const { rows } = await pool.query('SELECT DISTINCT city FROM locations ORDER BY city');
  return rows.map((r) => r.city);
}

module.exports = { findPlantContext, findDistinctCities };
