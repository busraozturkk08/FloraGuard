const express = require('express');
const { authenticateToken, authorizeRoles } = require('../middleware/authMiddleware');
const controller = require('../controllers/diseaseSymptomController');

const router = express.Router();

router.use(authenticateToken, authorizeRoles('admin'));

router.get('/', controller.listLinks);
router.post('/', controller.createLink);
router.delete('/', controller.removeLink);

module.exports = router;
