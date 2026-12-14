const apiKeyService = require('../services/apiKeyService');

async function listApiKeys(req, res, next) {
  try {
    const data = await apiKeyService.getUserApiKeys(req.user);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function createApiKey(req, res, next) {
  try {
    const data = await apiKeyService.addApiKey(req.body, req.user);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function revokeApiKey(req, res, next) {
  try {
    const data = await apiKeyService.revokeUserApiKey(req.params.id, req.user);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listApiKeys,
  createApiKey,
  revokeApiKey,
};