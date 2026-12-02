const userService = require('../services/userService');

async function listUsers(req, res, next) {
  try {
    const data = await userService.getAllUsers();
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function register(req, res, next) {
  try {
    const data = await userService.registerUser(req.body);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function login(req, res, next) {
  try {
    const data = await userService.loginUser(req.body);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listUsers,
  register,
  login,
};