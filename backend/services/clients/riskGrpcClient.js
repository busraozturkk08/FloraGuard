// Gateway -> Risk Servisi (gRPC) istemcisi
// Sözleşme: contracts/risk.proto (servisle aynı dosya)
const path = require('path');
const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');

const RISK_GRPC_URL = process.env.RISK_GRPC_URL || 'localhost:50051';
const DEADLINE_MS = Number(process.env.RISK_GRPC_TIMEOUT_MS || 5000);
const PROTO_PATH = path.join(__dirname, '..', '..', '..', 'contracts', 'risk.proto');

let client = null;

function getClient() {
  if (!client) {
    const definition = protoLoader.loadSync(PROTO_PATH, {
      keepCase: true,
      longs: Number,
      enums: String,
      defaults: true,
      oneofs: true,
    });
    const { RiskService } = grpc.loadPackageDefinition(definition).floraguard.risk;
    client = new RiskService(RISK_GRPC_URL, grpc.credentials.createInsecure());
  }
  return client;
}

function httpError(message, statusCode) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

function mapGrpcError(error) {
  switch (error.code) {
    case grpc.status.INVALID_ARGUMENT:
      return httpError(error.details, 400);
    case grpc.status.NOT_FOUND:
      return httpError(error.details, 404);
    case grpc.status.UNAVAILABLE:
    case grpc.status.DEADLINE_EXCEEDED:
      return httpError('Risk servisine şu an ulaşılamıyor.', 503);
    default:
      return httpError('Risk servisi hata döndürdü.', 502);
  }
}

function callRpc(method, request) {
  return new Promise((resolve, reject) => {
    getClient()[method](request, { deadline: Date.now() + DEADLINE_MS }, (error, response) => {
      if (error) return reject(mapGrpcError(error));
      return resolve(response);
    });
  });
}

module.exports = {
  checkPlantRisk: (request) => callRpc('CheckPlantRisk', request),
  checkSpeciesRisk: (request) => callRpc('CheckSpeciesRisk', request),
};
