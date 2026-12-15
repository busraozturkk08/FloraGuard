const symptomService = require('../services/symptomService');

async function createSymptom(req, res, next) {
  try {
    const data = await symptomService.addSymptom(req.body);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function deleteSymptom(req, res, next) {
  try {
    const data = await symptomService.removeSymptom(req.params.id);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

module.exports = { createSymptom, deleteSymptom };
