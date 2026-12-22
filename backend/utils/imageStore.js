// Fotoğraflı teşhis ve tanımada gelen görseli doğrular ve diske kaydeder.
// Şema (plant_identifications.image_path NOT NULL, diagnoses CHECK) fotoğrafın saklanmasını öngörür;
// görsel Tanıma Servisi'ne base64 olarak gider, veritabanına yalnızca dosya yolu yazılır.
const crypto = require('crypto');
const fs = require('fs/promises');
const path = require('path');

const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');
const MAX_BYTES = 5 * 1024 * 1024; // 5 MB (çözülmüş görsel)

function httpError(message, statusCode) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

// Dosya türünü uzantıya ya da istemcinin söylediğine değil, ilk baytlara (magic number) bakarak belirler.
function detectType(buf) {
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  return null;
}

// "data:image/jpeg;base64,AAAA..." ya da düz base64 kabul eder.
function decodeImage(input) {
  const raw = typeof input === 'string' ? input.trim() : '';
  const base64 = raw.replace(/^data:image\/[a-zA-Z+.-]+;base64,/, '').replace(/\s/g, '');
  if (!base64 || !/^[A-Za-z0-9+/]+={0,2}$/.test(base64)) {
    throw httpError('Görsel (image_base64) geçerli bir base64 metni değil.', 400);
  }
  const buffer = Buffer.from(base64, 'base64');
  if (buffer.length > MAX_BYTES) {
    throw httpError('Görsel en fazla 5 MB olabilir.', 413);
  }
  const ext = detectType(buffer);
  if (!ext) {
    throw httpError('Yalnızca JPEG ve PNG görseller kabul edilir.', 415);
  }
  return { base64, buffer, ext };
}

// Dosya adı rastgele üretilir; istemciden gelen hiçbir ad kullanılmaz (path traversal'a karşı).
async function saveImage({ buffer, ext }) {
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  const fileName = `${crypto.randomUUID()}.${ext}`;
  await fs.writeFile(path.join(UPLOAD_DIR, fileName), buffer);
  return `uploads/${fileName}`; // veritabanına yazılan göreli yol; /uploads altında sunulur
}

// Yalnızca uploads klasöründeki dosyayı siler; dosya zaten yoksa ya da silinemezse işlem durmaz.
async function deleteImage(storedPath) {
  if (typeof storedPath !== 'string' || !storedPath.startsWith('uploads/')) return;
  try {
    await fs.unlink(path.join(UPLOAD_DIR, path.basename(storedPath)));
  } catch (error) {
    if (error.code !== 'ENOENT') console.warn('[görsel] Silinemedi:', error.message);
  }
}

module.exports = { decodeImage, saveImage, deleteImage, UPLOAD_DIR, MAX_BYTES };
