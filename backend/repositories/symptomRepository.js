// Belirti kataloğu (yönetici). Okuma Teşhis Servisi (SOAP) üzerinden yapılır;
// servisler veritabanına yazmadığı için ekleme/silme Gateway'de (mimari kural 6).
const pool = require('../config/db');

async function createSymptom({ name, body_part }) {
  const query = `
    INSERT INTO symptoms (name, body_part)
    VALUES ($1, $2)
    RETURNING id, name, body_part
  `;
  const { rows } = await pool.query(query, [name, body_part]);
  return rows[0];
}

async function deleteSymptom(id) {
  const { rows } = await pool.query(
    'DELETE FROM symptoms WHERE id = $1 RETURNING id, name, body_part',
    [id]
  );
  return rows[0] || null;
}

module.exports = { createSymptom, deleteSymptom };
