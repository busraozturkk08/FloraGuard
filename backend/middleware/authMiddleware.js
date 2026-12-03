const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'floraguard_dev_secret_key';

function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token =
    authHeader && authHeader.startsWith('Bearer ')
      ? authHeader.slice(7).trim()
      : null;

  if (!token) {
    const err = new Error('Erişim için Bearer token gereklidir.');
    err.statusCode = 401;
    return next(err);
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    return next();
  } catch (verifyErr) {
    const err = new Error('Geçersiz veya süresi dolmuş token.');
    err.statusCode = 401;
    return next(err);
  }
}

function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      const err = new Error('Bu işlem için yetkiniz bulunmuyor.');
      err.statusCode = 403;
      return next(err);
    }
    return next();
  };
}

module.exports = {
  authenticateToken,
  authorizeRoles,
};