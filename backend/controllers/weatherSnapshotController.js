const weatherSnapshotService = require('../services/weatherSnapshotService');

async function listSnapshots(req, res, next) {
  try {
    const data = await weatherSnapshotService.getAllSnapshots();
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function latestSnapshot(req, res, next) {
  try {
    const data = await weatherSnapshotService.getLatestSnapshotByCity(req.query.city);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function listAllLatestSnapshots(req, res, next) {
  try {
    const data = await weatherSnapshotService.getAllLatestSnapshots();
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function createSnapshot(req, res, next) {
  try {
    const data = await weatherSnapshotService.addSnapshot(req.body);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listSnapshots,
  latestSnapshot,
  listAllLatestSnapshots,
  createSnapshot,
};