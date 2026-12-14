const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const userRepository = require('../repositories/userRepository');

const JWT_SECRET = process.env.JWT_SECRET || 'floraguard_dev_secret_key';

async function getAllUsers() {
  return userRepository.findAllUsers();
}

async function registerUser(payload) {
  const fullName = typeof payload.full_name === 'string' ? payload.full_name.trim() : '';
  const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
  const password = typeof payload.password === 'string' ? payload.password : '';
  const role = 'user';

  if (!fullName) {
    const err = new Error('Ad soyad (full_name) alanı zorunludur.');
    err.statusCode = 400;
    throw err;
  }

  if (!email || !email.includes('@')) {
    const err = new Error('Geçerli bir e-posta adresi (email) girilmelidir.');
    err.statusCode = 400;
    throw err;
  }

  if (password.length < 6) {
    const err = new Error('Şifre en az 6 karakter olmalıdır.');
    err.statusCode = 400;
    throw err;
  }

  const existing = await userRepository.findUserByEmail(email);
  if (existing) {
    const err = new Error('Bu e-posta adresi zaten kayıtlı.');
    err.statusCode = 409;
    throw err;
  }

  const passwordHash = await bcrypt.hash(password, 10);

  try {
    return await userRepository.createUser({
      full_name: fullName,
      email,
      password_hash: passwordHash,
      role,
    });
  } catch (dbErr) {
    if (dbErr.code === '23505') {
      const err = new Error('Bu e-posta adresi zaten kayıtlı.');
      err.statusCode = 409;
      throw err;
    }
    throw dbErr;
  }
}

async function loginUser(payload) {
  const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
  const password = typeof payload.password === 'string' ? payload.password : '';

  if (!email || !password) {
    const err = new Error('E-posta ve şifre alanları zorunludur.');
    err.statusCode = 400;
    throw err;
  }

  const user = await userRepository.findUserByEmail(email);
  if (!user) {
    const err = new Error('E-posta veya şifre hatalı.');
    err.statusCode = 401;
    throw err;
  }

  const isMatch = await bcrypt.compare(password, user.password_hash);
  if (!isMatch) {
    const err = new Error('E-posta veya şifre hatalı.');
    err.statusCode = 401;
    throw err;
  }

  const token = jwt.sign(
    { userId: user.id, email: user.email, role: user.role },
    JWT_SECRET,
    { expiresIn: '7d' }
  );

  return {
    token,
    user: {
      id: user.id,
      full_name: user.full_name,
      email: user.email,
      role: user.role,
      created_at: user.created_at,
    },
  };
}

module.exports = {
  getAllUsers,
  registerUser,
  loginUser,
};