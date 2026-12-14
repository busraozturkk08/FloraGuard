const express = require('express');
const { authenticateToken, authorizeRoles } = require('../middleware/authMiddleware');
const userController = require('../controllers/userController');

const router = express.Router();

router.get('/', authenticateToken, authorizeRoles('admin'), userController.listUsers);
router.post('/', userController.register);
router.post('/login', userController.login);

module.exports = router;