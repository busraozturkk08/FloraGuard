// Veri erişim katmanı: PostgreSQL bağlantı havuzu.
// Bağlantı bilgileri backend ile aynı ortam değişkenlerinden okunur (.env repoya konmaz).
const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 5432,
  database: process.env.DB_NAME || 'floraguard',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD,
});

pool.on('error', (err) => {
  console.error('[plant-id-service] PostgreSQL bağlantı hatası:', err.message);
});

module.exports = pool;
