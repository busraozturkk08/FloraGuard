const express = require('express');
const userController = require('../controllers/userController');

const router = express.Router();

router.get('/', userController.listUsers);
router.post('/', userController.register);
router.post('/login', userController.login);

module.exports = router;