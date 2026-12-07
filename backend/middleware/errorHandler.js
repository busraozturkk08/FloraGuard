function mapPgError(err) {
  switch (err.code) {
    case '23505':
      return {
        statusCode: 409,
        message: 'Bu kayıt zaten mevcut (benzersizlik kısıtı ihlali).',
      };
    case '23503':
      return {
        statusCode: 400,
        message: 'İlişkili kayıt bulunamadı veya referans bütünlüğü ihlali oluştu.',
      };
    case '23514':
      return {
        statusCode: 400,
        message: 'Gönderilen veri veritabanı kısıtlarına (CHECK) uymuyor.',
      };
    case '23502':
      return {
        statusCode: 400,
        message: 'Zorunlu alanlardan biri eksik bırakıldı.',
      };
    case '22P02':
      return {
        statusCode: 400,
        message: 'Geçersiz veri formatı gönderildi.',
      };
    case 'P0001':
      return {
        statusCode: 400,
        message: err.message || 'Veritabanı kuralı nedeniyle işlem engellendi.',
      };
    default:
      return null;
  }
}

function errorHandler(err, req, res, next) {
  console.error('API Hatası:', err);

  if (res.headersSent) {
    return next(err);
  }

  const mappedPg = err && err.code ? mapPgError(err) : null;
  const statusCode = err.statusCode || (mappedPg ? mappedPg.statusCode : 500);
  const message =
    err.statusCode
      ? err.message || 'İstek işlenirken bir hata oluştu.'
      : mappedPg
        ? mappedPg.message
        : err.message || 'Sunucu iç hatası oluştu.';

  res.status(statusCode).json({
    success: false,
    message,
  });
}

module.exports = errorHandler;