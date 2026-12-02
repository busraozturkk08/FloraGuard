const pool = require('../config/db');

async function findAllSnapshots() {
  const query = `
    SELECT
      id,
      city,
      temperature_c,
      humidity,
      rain_mm,
      fetched_at
    FROM weather_snapshots
    ORDER BY fetched_at DESC, id DESC
  `;
  const { rows } = await pool.query(query);
  return rows;
}

async function findLatestSnapshotByCity(city) {
  const query = `
    SELECT
      id,
      city,
      temperature_c,
      humidity,
      rain_mm,
      fetched_at
    FROM weather_snapshots
    WHERE LOWER(city) = LOWER($1)
    ORDER BY fetched_at DESC, id DESC
    LIMIT 1
  `;
  const { rows } = await pool.query(query, [city]);
  return rows[0] || null;
}

async function createSnapshot({ city, temperature_c, humidity, rain_mm, fetched_at }) {
  const query = `
    INSERT INTO weather_snapshots (
      city,
      temperature_c,
      humidity,
      rain_mm,
      fetched_at
    )
    VALUES ($1, $2, $3, $4, COALESCE($5, NOW()))
    RETURNING
      id,
      city,
      temperature_c,
      humidity,
      rain_mm,
      fetched_at
  `;
  const values = [
    city,
    temperature_c,
    humidity,
    rain_mm,
    fetched_at || null,
  ];
  const { rows } = await pool.query(query, values);
  return rows[0];
}

module.exports = {
  findAllSnapshots,
  findLatestSnapshotByCity,
  createSnapshot,
};