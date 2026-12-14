const crypto = require('crypto');
const apiKeyRepository = require('../repositories/apiKeyRepository');

function validateId(id) {
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    const err = new Error('Geçersiz API anahtarı ID değeri.');
    err.statusCode = 400;
    throw err;
  }
  return numericId;
}

function extractUserId(user) {
  const rawId = user?.id ?? user?.userId ?? user?.sub;
  const numericId = Number(rawId);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    const err = new Error('Kimlik doğrulama bilgisi geçersiz.');
    err.statusCode = 401;
    throw err;
  }
  return numericId;
}

function hashApiKey(rawKey) {
  return crypto.createHash('sha256').update(rawKey).digest('hex');
}

function generateRawApiKey() {
  const randomPart = crypto.randomBytes(24).toString('hex');
  return `fg_${randomPart}`;
}

async function getUserApiKeys(currentUser) {
  const userId = extractUserId(currentUser);
  return apiKeyRepository.findApiKeysByUserId(userId);
}

async function addApiKey(payload, currentUser) {
  const userId = extractUserId(currentUser);
  const name = typeof payload?.name === 'string' ? payload.name.trim() : '';
  const rawExpiresAt =
    payload?.expires_at !== undefined && payload?.expires_at !== null && payload?.expires_at !== ''
      ? String(payload.expires_at).trim()
      : null;

  if (!name) {
    const err = new Error('API anahtarı için bir isim (name) girilmelidir.');
    err.statusCode = 400;
    throw err;
  }

  if (name.length > 100) {
    const err = new Error('API anahtarı adı en fazla 100 karakter olabilir.');
    err.statusCode = 400;
    throw err;
  }

  let expiresAt = null;
  if (rawExpiresAt) {
    const parsedDate = new Date(rawExpiresAt);
    if (Number.isNaN(parsedDate.getTime())) {
      const err = new Error('Geçerli bir son kullanma tarihi (expires_at) girilmelidir.');
      err.statusCode = 400;
      throw err;
    }
    if (parsedDate.getTime() <= Date.now()) {
      const err = new Error('Son kullanma tarihi (expires_at) şu andan ileri bir tarih olmalıdır.');
      err.statusCode = 400;
      throw err;
    }
    expiresAt = parsedDate.toISOString();
  }

  const rawKey = generateRawApiKey();
  const keyPrefix = rawKey.slice(0, 12);
  const keyHash = hashApiKey(rawKey);

  try {
    const created = await apiKeyRepository.createApiKey({
      user_id: userId,
      name,
      key_prefix: keyPrefix,
      key_hash: keyHash,
      expires_at: expiresAt,
    });

    return {
      ...created,
      api_key: rawKey,
    };
  } catch (dbErr) {
    if (dbErr.code === '23505') {
      const err = new Error('Çakışan bir API anahtarı üretildi, lütfen tekrar deneyin.');
      err.statusCode = 409;
      throw err;
    }
    if (dbErr.code === '23514') {
      const err = new Error('API anahtarı son kullanma tarihi kısıtını sağlamıyor.');
      err.statusCode = 400;
      throw err;
    }
    throw dbErr;
  }
}

async function revokeUserApiKey(id, currentUser) {
  const numericId = validateId(id);
  const userId = extractUserId(currentUser);

  const existing = await apiKeyRepository.findApiKeyById(numericId);
  if (!existing) {
    const err = new Error('API anahtarı bulunamadı.');
    err.statusCode = 404;
    throw err;
  }

  if (currentUser.role !== 'admin' && Number(existing.user_id) !== userId) {
    const err = new Error('Başka bir kullanıcıya ait API anahtarını iptal edemezsiniz.');
    err.statusCode = 403;
    throw err;
  }

  const updated = await apiKeyRepository.revokeApiKey(numericId);
  if (!updated) {
    const err = new Error('API anahtarı bulunamadı.');
    err.statusCode = 404;
    throw err;
  }
  return updated;
}

module.exports = {
  getUserApiKeys,
  addApiKey,
  revokeUserApiKey,
};