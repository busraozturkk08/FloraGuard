// FloraGuard - Bilgi Servisi (gRPC, Perenual sarmalayıcı)
// Servis kataloğu: "Bilgi Servisi | gRPC | Tür bilgisi getir, tür ara"
// Sözleşme: contracts/species_info.proto
// Gereksinim: T-03
//
// Bu servis veritabanına bağlanmaz. "Önce veritabanına bak, yoksa bu servise sor, sonucu kaydet"
// akışını Gateway yürütür (backend/services/speciesLookupService.js).

const path = require('path');
const dotenv = require('dotenv');

// Önce servisin kendi .env dosyası, yoksa backend/.env okunur (zaten tanımlı değişken ezilmez).
dotenv.config();
dotenv.config({ path: path.join(__dirname, '..', '..', '..', 'backend', '.env') });

const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');

const perenual = require('./perenualClient');
const TtlCache = require('./cache');
const { toSummary, toSpeciesInfo } = require('./mapping');

const PORT = Number(process.env.SPECIES_INFO_GRPC_PORT || 50052);
const PROTO_PATH = path.join(__dirname, '..', '..', '..', 'contracts', 'species_info.proto');
const MAX_RESULTS = 10;

// Tür bilgisi neredeyse hiç değişmez ve günlük kota sınırlıdır; aramalar 24 saat bellekte tutulur.
const searchCache = new TtlCache(24 * 60 * 60 * 1000);

const packageDefinition = protoLoader.loadSync(PROTO_PATH, {
  keepCase: true,
  longs: Number,
  enums: String,
  defaults: true,
  oneofs: true,
});
const proto = grpc.loadPackageDefinition(packageDefinition).floraguard.speciesinfo;

const STATUS_BY_KIND = {
  unavailable: grpc.status.UNAVAILABLE,
  not_found: grpc.status.NOT_FOUND,
  failed: grpc.status.INTERNAL,
};

function grpcError(code, message) {
  const err = new Error(message);
  err.code = code;
  return err;
}

function unary(handler) {
  return async (call, callback) => {
    try {
      callback(null, await handler(call.request));
    } catch (error) {
      if (error instanceof perenual.ExternalApiError) {
        console.error('[species-info-grpc]', error.message);
        return callback(grpcError(STATUS_BY_KIND[error.kind], error.message));
      }
      if (typeof error.code === 'number') return callback(error);
      console.error('[species-info-grpc]', error);
      callback(grpcError(grpc.status.INTERNAL, 'Bilgi servisi iç hatası.'));
    }
  };
}

const currentSource = () => (perenual.isMockMode() ? 'mock' : 'perenual');

const handlers = {
  SearchSpecies: unary(async (request) => {
    const query = String(request.query || '').trim();
    if (query.length < 3) {
      throw grpcError(grpc.status.INVALID_ARGUMENT, 'Arama için en az 3 harf yazılmalıdır.');
    }
    const key = query.toLowerCase();
    const cached = searchCache.get(key);
    if (cached) return { ...cached, cached: true };

    const rows = await perenual.search(query);
    const results = rows.map(toSummary).filter((r) => r.external_id && r.scientific_name).slice(0, MAX_RESULTS);
    const response = { results, source: currentSource() };
    searchCache.set(key, response);
    return { ...response, cached: false };
  }),

  GetSpecies: unary(async (request) => {
    const id = Number(request.external_id);
    if (!Number.isInteger(id) || id <= 0) {
      throw grpcError(grpc.status.INVALID_ARGUMENT, 'Geçerli bir external_id girilmelidir.');
    }
    const info = toSpeciesInfo(await perenual.details(id), currentSource());
    if (!info) {
      throw grpcError(
        grpc.status.FAILED_PRECONDITION,
        'Bu türün sulama ya da ışık bilgisi Perenual hesabınızda açık değil; tür eklenemedi. Başka bir sonuç deneyin.'
      );
    }
    return info;
  }),
};

function createServer() {
  const server = new grpc.Server();
  server.addService(proto.SpeciesInfoService.service, handlers);
  return server;
}

if (require.main === module) {
  createServer().bindAsync(`0.0.0.0:${PORT}`, grpc.ServerCredentials.createInsecure(), (err) => {
    if (err) {
      console.error('Bilgi Servisi başlatılamadı:', err.message);
      process.exit(1);
    }
    const mode = perenual.isMockMode() ? 'SAHTE MOD (PERENUAL_API_KEY yok)' : 'Perenual';
    console.log(`Bilgi Servisi (gRPC) localhost:${PORT} adresinde çalışıyor [${mode}]`);
  });
}

module.exports = { createServer, proto };
