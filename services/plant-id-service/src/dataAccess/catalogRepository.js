// Veri erişim katmanı: eşleştirme için tür ve hastalık kataloğu.
// Katalog nadiren değiştiği için 10 dakika bellekte tutulur (her fotoğrafta veritabanına gidilmez).
const pool = require('./db');

const CACHE_TTL_MS = 10 * 60 * 1000;
let cache = null;

async function loadCatalog() {
  if (cache && Date.now() < cache.expiresAt) return cache.value;

  const [species, diseases] = await Promise.all([
    pool.query('SELECT id, common_name, scientific_name FROM species WHERE scientific_name IS NOT NULL'),
    pool.query('SELECT id, name, external_api_name FROM diseases WHERE external_api_name IS NOT NULL'),
  ]);
  const value = { species: species.rows, diseases: diseases.rows };
  cache = { value, expiresAt: Date.now() + CACHE_TTL_MS };
  return value;
}

module.exports = { loadCatalog };
