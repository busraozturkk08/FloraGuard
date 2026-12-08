const express = require('express');
const weatherSnapshotController = require('../controllers/weatherSnapshotController');

const router = express.Router();

router.get('/', weatherSnapshotController.listSnapshots);
router.get('/latest/all', weatherSnapshotController.listAllLatestSnapshots);
router.get('/latest', weatherSnapshotController.latestSnapshot);
router.post('/', weatherSnapshotController.createSnapshot);

module.exports = router;