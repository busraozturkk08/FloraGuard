const express = require('express');
const { authenticateToken } = require('../middleware/authMiddleware');
const apiKeyController = require('../controllers/apiKeyController');

const router = express.Router();

router.use(authenticateToken);

router.get('/', apiKeyController.listApiKeys);
router.post('/', apiKeyController.createApiKey);
router.patch('/:id/revoke', apiKeyController.revokeApiKey);

module.exports = router;