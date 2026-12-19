const express = require('express');
const { authenticateToken, authorizeRoles } = require('../middleware/authMiddleware');
const userController = require('../controllers/userController');

const router = express.Router();

router.get('/', authenticateToken, authorizeRoles('admin'), userController.listUsers);
router.post('/', userController.register);
router.post('/login', userController.login);

// K-07: kullanıcının kendi hesabı
router.put('/me', authenticateToken, userController.updateProfile);
router.put('/me/password', authenticateToken, userController.changePassword);

module.exports = router;