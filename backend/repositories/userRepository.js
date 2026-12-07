const pool = require('../config/db');

async function findAllUsers() {
  const query = `
    SELECT
      id,
      full_name,
      email_masked,
      role,
      created_at
    FROM v_users_masked
    ORDER BY id DESC
  `;
  const { rows } = await pool.query(query);
  return rows;
}

async function findUserByEmail(email) {
  const query = `
    SELECT
      id,
      full_name,
      email,
      password_hash,
      role,
      created_at
    FROM users
    WHERE LOWER(email) = LOWER($1)
    LIMIT 1
  `;
  const { rows } = await pool.query(query, [email]);
  return rows[0] || null;
}

async function createUser({ full_name, email, password_hash, role }) {
  const query = `
    INSERT INTO users (
      full_name,
      email,
      password_hash,
      role
    )
    VALUES ($1, $2, $3, $4)
    RETURNING
      id,
      full_name,
      email,
      role,
      created_at
  `;
  const { rows } = await pool.query(query, [full_name, email, password_hash, role]);
  return rows[0];
}

module.exports = {
  findAllUsers,
  findUserByEmail,
  createUser,
};