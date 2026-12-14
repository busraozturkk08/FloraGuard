const express = require('express');
const { authenticateToken, authorizeRoles } = require('../middleware/authMiddleware');
const weatherSnapshotController = require('../controllers/weatherSnapshotController');

const router = express.Router();

router.use(authenticateToken);

router.get('/', weatherSnapshotController.listSnapshots);
router.get('/latest/all', weatherSnapshotController.listAllLatestSnapshots);
router.get('/latest', weatherSnapshotController.latestSnapshot);
// Elle hava kaydı eklemek trigger'ı tetikler (risk uyarısı üretir); yalnızca yönetici.
router.post('/', authorizeRoles('admin'), weatherSnapshotController.createSnapshot);

module.exports = router;