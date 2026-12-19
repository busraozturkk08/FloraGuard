const diseaseSymptomService = require('../services/diseaseSymptomService');

async function listLinks(req, res, next) {
  try {
    const data = await diseaseSymptomService.listLinks();
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function createLink(req, res, next) {
  try {
    const data = await diseaseSymptomService.link(req.body);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function removeLink(req, res, next) {
  try {
    const data = await diseaseSymptomService.unlink(req.body);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

module.exports = { listLinks, createLink, removeLink };
