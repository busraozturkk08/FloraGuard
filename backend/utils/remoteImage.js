// Dış API'nin verdiği tür resmini indirip diske kaydeder.
// Perenual'ın resim adresleri 24 saat sonra geçersiz olduğu için adres değil, dosyanın kendisi saklanır.
const { decodeImage, saveImage, MAX_BYTES } = require('./imageStore');

const TIMEOUT_MS = 20000; // Perenual'ın resim sunucusu bazen 10 saniyeden geç cevap veriyor
// Yalnızca bilinen resim sunucularına gidilir; dış API'den gelen rastgele bir adrese istek atılmaz (SSRF'ye karşı).
const ALLOWED_HOSTS = (process.env.SPECIES_IMAGE_HOSTS || 'perenual.com,wasabisys.com')
  .split(',')
  .map((h) => h.trim().toLowerCase())
  .filter(Boolean);

function isAllowed(rawUrl) {
  let url;
  try {
    url = new URL(rawUrl);
  } catch {
    return false;
  }
  const known = ALLOWED_HOSTS.some((h) => url.hostname === h || url.hostname.endsWith(`.${h}`));
  return known && (url.protocol === 'https:' || url.hostname === 'localhost');
}

// Resim alınamazsa null döner: resim eksikliği tür eklemeyi engellememeli.
async function downloadImage(url) {
  if (!url) return null;
  try {
    if (!isAllowed(url)) throw new Error('izin verilmeyen adres');
    const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    if (Number(response.headers.get('content-length')) > MAX_BYTES) throw new Error('dosya çok büyük');
    const buffer = Buffer.from(await response.arrayBuffer());
    return await saveImage(decodeImage(buffer.toString('base64')));
  } catch (error) {
    console.warn('[tür resmi] İndirilemedi:', error.message);
    return null;
  }
}

module.exports = { downloadImage };
