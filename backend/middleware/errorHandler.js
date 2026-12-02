function errorHandler(err, req, res, next) {
  console.error('API Hatası:', err);

  if (res.headersSent) {
    return next(err);
  }

  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    success: false,
    message: err.message || 'Sunucu iç hatası oluştu.',
  });
}

module.exports = errorHandler;