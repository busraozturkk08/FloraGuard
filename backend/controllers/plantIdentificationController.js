const plantIdentificationService = require('../services/plantIdentificationService');

async function listIdentifications(req, res, next) {
  try {
    const data = await plantIdentificationService.getAllIdentifications(req.user);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function getIdentification(req, res, next) {
  try {
    const data = await plantIdentificationService.getIdentificationById(req.params.id, req.user);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function createIdentification(req, res, next) {
  try {
    const data = await plantIdentificationService.addIdentification(req.body, req.user);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listIdentifications,
  getIdentification,
  createIdentification,
};