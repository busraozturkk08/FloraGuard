// İş süreci (orkestrasyon): veritabanında olmayan türü dış API'den ekleme (T-03)
// Doküman 4.3, madde 4: "Tür bilgisi veritabanında yoksa dış API'den çekilip kaydedilir, sonra bitki oluşturulur."
//
// Akış: Gateway -> species tablosu (varsa burada biter)
//               -> Bilgi Servisi (gRPC) -> Perenual
//               -> species tablosuna kayıt; sonraki kullanıcı için artık veritabanından gelir
const speciesRepository = require('../repositories/speciesRepository');
const speciesInfoClient = require('./clients/speciesInfoGrpcClient');
const { downloadImage } = require('../utils/remoteImage');
const { deleteImage } = require('../utils/imageStore');
const { httpError, parsePositiveId } = require('./plantAccess');

// Büyük/küçük harf ve Türkçe karakter farkını yok sayar: "Iris" = "iris", "Çilek" = "cilek"
function fold(value) {
  return String(value || '')
    .toLocaleLowerCase('tr-TR')
    .replace(/ı/g, 'i')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

async function searchSpecies(rawQuery, { external = false } = {}) {
  const query = typeof rawQuery === 'string' ? rawQuery.trim() : '';
  if (query.length < 3) throw httpError('Arama için en az 3 harf yazılmalıdır.', 400);
  if (query.length > 100) throw httpError('Arama metni en fazla 100 karakter olabilir.', 400);

  if (!external) {
    const key = fold(query);
    const all = await speciesRepository.findAllSpecies();
    const found = all.filter((s) => fold(s.common_name).includes(key) || fold(s.scientific_name).includes(key));
    if (found.length) return { source: 'database', results: found };
  }

  const { results, source } = await speciesInfoClient.searchSpecies(query);
  return { source, results };
}

// Perenual resminin adresi 24 saat geçerli olduğu için resim hemen indirilir. Resim yoksa null döner.
async function fetchImage(info) {
  if (!info.image_url) {
    console.log(`[tür resmi] ${info.scientific_name}: Perenual resim vermedi (ücretsiz planda kapalı olabilir)`);
    return null;
  }
  const imagePath = await downloadImage(info.image_url);
  if (!imagePath) return null;
  console.log(`[tür resmi] ${info.scientific_name}: kaydedildi`);
  return {
    image_path: imagePath,
    image_credit: ['Perenual', info.image_license].filter(Boolean).join(' · ').slice(0, 255),
    image_source_url: /^https?:\/\//.test(info.image_license_url) ? info.image_license_url.slice(0, 500) : null,
  };
}

// Daha önce resimsiz kaydedilmiş türün resmini tamamlar; var olan resme dokunmaz.
async function fillMissingImage(species, info) {
  if (species.image_path) return species;
  const image = await fetchImage(info);
  if (!image) return species;
  const updated = await speciesRepository.setImageIfMissing(species.id, image);
  if (updated) return updated;
  await deleteImage(image.image_path); // bu arada başka bir istek resmi kaydetmiş
  return speciesRepository.findSpeciesById(species.id);
}

async function importSpecies(rawExternalId) {
  const externalId = parsePositiveId(rawExternalId, 'tür ID');
  const info = await speciesInfoClient.getSpecies(externalId);

  const scientificName = info.scientific_name.slice(0, 150);
  const existing = await speciesRepository.findSpeciesByScientificName(scientificName);
  if (existing) return { created: false, source: 'database', species: await fillMissingImage(existing, info) };

  const commonName = info.common_name.slice(0, 100);
  const fields = {
    common_name: (await speciesRepository.findSpeciesByCommonName(commonName))
      ? `${commonName} (${scientificName})`.slice(0, 100) // aynı adlı başka tür varsa ayırt edilsin
      : commonName,
    scientific_name: scientificName,
    watering_interval_days: info.watering_interval_days,
    light_need: info.light_need,
    min_temp_c: info.min_temp_c ?? null,
    care_notes: info.care_notes,
    soil_type: info.soil_type || null,
    habitat: info.habitat,
    needs_review: true, // hemen kullanılabilir; yönetici sonradan kontrol eder
  };

  Object.assign(fields, await fetchImage(info));

  try {
    return { created: true, source: info.source, species: await speciesRepository.createSpecies(fields) };
  } catch (error) {
    await deleteImage(fields.image_path); // tür kaydedilemediyse resim sahipsiz kalmasın
    // İki kullanıcı aynı anda aynı türü eklediyse ikincisi hazır kaydı alır
    const raced = error.code === '23505' && (await speciesRepository.findSpeciesByScientificName(scientificName));
    if (raced) return { created: false, source: 'database', species: raced };
    throw error;
  }
}

module.exports = { searchSpecies, importSpecies, fold };
