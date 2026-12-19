// İş süreci (orkestrasyon): veritabanında olmayan türü dış API'den ekleme (T-03)
// Doküman 4.3, madde 4: "Tür bilgisi veritabanında yoksa dış API'den çekilip kaydedilir, sonra bitki oluşturulur."
//
// Akış: Gateway -> species tablosu (varsa burada biter)
//               -> Bilgi Servisi (gRPC) -> Perenual
//               -> species tablosuna kayıt; sonraki kullanıcı için artık veritabanından gelir
const speciesRepository = require('../repositories/speciesRepository');
const speciesInfoClient = require('./clients/speciesInfoGrpcClient');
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

async function importSpecies(rawExternalId) {
  const externalId = parsePositiveId(rawExternalId, 'tür ID');
  const info = await speciesInfoClient.getSpecies(externalId);

  const scientificName = info.scientific_name.slice(0, 150);
  const existing = await speciesRepository.findSpeciesByScientificName(scientificName);
  if (existing) return { created: false, source: 'database', species: existing };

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

  try {
    return { created: true, source: info.source, species: await speciesRepository.createSpecies(fields) };
  } catch (error) {
    // İki kullanıcı aynı anda aynı türü eklediyse ikincisi hazır kaydı alır
    const raced = error.code === '23505' && (await speciesRepository.findSpeciesByScientificName(scientificName));
    if (raced) return { created: false, source: 'database', species: raced };
    throw error;
  }
}

module.exports = { searchSpecies, importSpecies, fold };
