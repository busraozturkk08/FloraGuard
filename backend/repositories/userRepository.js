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

// password_hash içerir; yalnızca şifre kontrolü için kullanılır, cevaba konmaz
async function findUserById(id) {
  const { rows } = await pool.query(
    'SELECT id, full_name, email, password_hash, role, created_at FROM users WHERE id = $1',
    [id]
  );
  return rows[0] || null;
}

async function updateProfile(id, { full_name, email }) {
  const { rows } = await pool.query(
    'UPDATE users SET full_name = $2, email = $3 WHERE id = $1 RETURNING id, full_name, email, role, created_at',
    [id, full_name, email]
  );
  return rows[0] || null;
}

async function updatePasswordHash(id, passwordHash) {
  await pool.query('UPDATE users SET password_hash = $2 WHERE id = $1', [id, passwordHash]);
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
  findUserById,
  updateProfile,
  updatePasswordHash,
  createUser,
};