const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const userRepository = require('../repositories/userRepository');
const { httpError } = require('./plantAccess');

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

// ---- K-07: profil ve şifre güncelleme (kullanıcı yalnızca kendi hesabını değiştirir) ----
async function requireCurrentUser(currentUser, currentPassword) {
  const user = await userRepository.findUserById(Number(currentUser.userId));
  if (!user) throw httpError('Kullanıcı bulunamadı.', 404);
  // 401 değil 400: arayüz 401'i "oturum doldu" sayıp çıkış yaptırıyor
  if (typeof currentPassword !== 'string' || !(await bcrypt.compare(currentPassword, user.password_hash))) {
    throw httpError('Mevcut şifre hatalı.', 400);
  }
  return user;
}

async function updateProfile(currentUser, payload) {
  const fullName = typeof payload?.full_name === 'string' ? payload.full_name.trim() : '';
  const email = typeof payload?.email === 'string' ? payload.email.trim().toLowerCase() : '';
  if (!fullName || fullName.length > 100) throw httpError('Ad soyad 1 ile 100 karakter arasında olmalıdır.', 400);
  if (!email.includes('@') || email.length > 150) throw httpError('Geçerli bir e-posta adresi girilmelidir.', 400);

  const user = await requireCurrentUser(currentUser, payload.current_password);
  const sameEmail = await userRepository.findUserByEmail(email);
  if (sameEmail && sameEmail.id !== user.id) throw httpError('Bu e-posta adresi zaten kayıtlı.', 409);
  return userRepository.updateProfile(user.id, { full_name: fullName, email });
}

async function changePassword(currentUser, payload) {
  const newPassword = typeof payload?.new_password === 'string' ? payload.new_password : '';
  if (newPassword.length < 6) throw httpError('Yeni şifre en az 6 karakter olmalıdır.', 400);
  const user = await requireCurrentUser(currentUser, payload.current_password);
  await userRepository.updatePasswordHash(user.id, await bcrypt.hash(newPassword, 10));
}

module.exports = {
  updateProfile,
  changePassword,
  getAllUsers,
  registerUser,
  loginUser,
};