// FloraGuard - Risk Servisi (gRPC)
// Servis kataloğu: "Risk Servisi | gRPC | Bitki için hava kaynaklı hastalık riskini hesapla"
// Sözleşme: contracts/risk.proto
// Gereksinimler: R-01 (eşikler diseases tablosunda), R-02, R-03, R-04

const path = require('path');
const dotenv = require('dotenv');

// Önce servisin kendi .env dosyası, yoksa backend/.env okunur (zaten tanımlı değişken ezilmez).
dotenv.config();
dotenv.config({ path: path.join(__dirname, '..', '..', '..', 'backend', '.env') });

const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');

const repository = require('./dataAccess/riskRepository');
const { buildRiskResponse, validateWeather } = require('./riskLogic');

const PORT = Number(process.env.RISK_GRPC_PORT || 50051);
const PROTO_PATH = path.join(__dirname, '..', '..', '..', 'contracts', 'risk.proto');

const packageDefinition = protoLoader.loadSync(PROTO_PATH, {
  keepCase: true, // alan adları proto'daki gibi kalsın (user_plant_id)
  longs: Number,
  enums: String,
  defaults: true,
  oneofs: true,
});
const riskProto = grpc.loadPackageDefinition(packageDefinition).floraguard.risk;

function grpcError(code, message) {
  const err = new Error(message);
  err.code = code;
  return err;
}

function readWeather(request) {
  const temperatureC = Number(request.temperature_c);
  const humidity = Number(request.humidity);
  const problem = validateWeather(temperatureC, humidity);
  if (problem) throw grpcError(grpc.status.INVALID_ARGUMENT, problem);
  return { temperatureC, humidity };
}

function requireId(value, fieldName) {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw grpcError(grpc.status.INVALID_ARGUMENT, `Geçerli bir ${fieldName} girilmelidir.`);
  }
  return id;
}

// gRPC callback'li işleyiciyi async fonksiyonla yazabilmek için sarmalayıcı
function unary(handler) {
  return async (call, callback) => {
    try {
      callback(null, await handler(call.request));
    } catch (error) {
      if (typeof error.code === 'number') {
        return callback(error);
      }
      console.error('[risk-grpc]', error);
      callback(grpcError(grpc.status.INTERNAL, 'Risk servisi iç hatası.'));
    }
  };
}

const handlers = {
  CheckPlantRisk: unary(async (request) => {
    const userPlantId = requireId(request.user_plant_id, 'user_plant_id');
    const { temperatureC, humidity } = readWeather(request);

    const plant = await repository.findPlantWithSpecies(userPlantId);
    if (!plant) throw grpcError(grpc.status.NOT_FOUND, 'Bitki bulunamadı.');

    const rows = await repository.findSpeciesDiseaseRisks(plant.species_id, temperatureC, humidity);
    return buildRiskResponse(plant, rows, temperatureC, humidity);
  }),

  CheckSpeciesRisk: unary(async (request) => {
    const speciesId = requireId(request.species_id, 'species_id');
    const { temperatureC, humidity } = readWeather(request);

    const species = await repository.findSpecies(speciesId);
    if (!species) throw grpcError(grpc.status.NOT_FOUND, 'Bitki türü bulunamadı.');

    const rows = await repository.findSpeciesDiseaseRisks(speciesId, temperatureC, humidity);
    return buildRiskResponse(species, rows, temperatureC, humidity);
  }),
};

function start() {
  const server = new grpc.Server();
  server.addService(riskProto.RiskService.service, handlers);
  server.bindAsync(`0.0.0.0:${PORT}`, grpc.ServerCredentials.createInsecure(), (err) => {
    if (err) {
      console.error('Risk Servisi başlatılamadı:', err.message);
      process.exit(1);
    }
    console.log(`Risk Servisi (gRPC) localhost:${PORT} adresinde çalışıyor`);
  });
}

if (require.main === module) {
  start();
}

module.exports = { handlers };
