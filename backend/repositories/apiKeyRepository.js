const pool = require('../config/db');

async function findApiKeysByUserId(userId) {
  const query = `
    SELECT
      id,
      user_id,
      name,
      key_prefix,
      is_active,
      created_at,
      last_used_at,
      expires_at
    FROM api_keys
    WHERE user_id = $1
    ORDER BY created_at DESC, id DESC
  `;
  const { rows } = await pool.query(query, [userId]);
  return rows;
}

async function findApiKeyById(id) {
  const query = `
    SELECT
      id,
      user_id,
      name,
      key_prefix,
      key_hash,
      is_active,
      created_at,
      last_used_at,
      expires_at
    FROM api_keys
    WHERE id = $1
  `;
  const { rows } = await pool.query(query, [id]);
  return rows[0] || null;
}

async function createApiKey({ user_id, name, key_prefix, key_hash, expires_at }) {
  const query = `
    INSERT INTO api_keys (
      user_id,
      name,
      key_prefix,
      key_hash,
      expires_at
    )
    VALUES ($1, $2, $3, $4, $5)
    RETURNING
      id,
      user_id,
      name,
      key_prefix,
      is_active,
      created_at,
      last_used_at,
      expires_at
  `;
  const { rows } = await pool.query(query, [
    user_id,
    name,
    key_prefix,
    key_hash,
    expires_at || null,
  ]);
  return rows[0];
}

async function revokeApiKey(id) {
  const query = `
    UPDATE api_keys
    SET is_active = FALSE
    WHERE id = $1
    RETURNING
      id,
      user_id,
      name,
      key_prefix,
      is_active,
      created_at,
      last_used_at,
      expires_at
  `;
  const { rows } = await pool.query(query, [id]);
  return rows[0] || null;
}

module.exports = {
  findApiKeysByUserId,
  findApiKeyById,
  createApiKey,
  revokeApiKey,
};