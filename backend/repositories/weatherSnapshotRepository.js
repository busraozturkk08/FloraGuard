const pool = require('../config/db');

function normalizeTurkishSearch(value) {
  return String(value || '')
    .trim()
    .replace(/İ/g, 'i')
    .replace(/I/g, 'ı')
    .toLowerCase()
    .replace(/i̇/g, 'i')
    .replace(/ı/g, 'i')
    .replace(/ş/g, 's')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c');
}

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
  const normalizedTarget = normalizeTurkishSearch(city);
  const query = `
    SELECT
      city,
      temperature_c,
      humidity,
      rain_mm,
      fetched_at
    FROM v_latest_weather
    ORDER BY fetched_at DESC
  `;
  const { rows } = await pool.query(query);
  return rows.find((row) => normalizeTurkishSearch(row.city) === normalizedTarget) || null;
}

async function findAllLatestSnapshots() {
  const query = `
    SELECT
      city,
      temperature_c,
      humidity,
      rain_mm,
      fetched_at
    FROM v_latest_weather
    ORDER BY city ASC
  `;
  const { rows } = await pool.query(query);
  return rows;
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
  findAllLatestSnapshots,
  createSnapshot,
};