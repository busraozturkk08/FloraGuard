// Gateway -> Bilgi Servisi (gRPC) istemcisi
// Sözleşme: contracts/species_info.proto (servisle aynı dosya)
const path = require('path');
const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');

const SPECIES_INFO_GRPC_URL = process.env.SPECIES_INFO_GRPC_URL || 'localhost:50052';
// Servisin Perenual beklemesinden (10 sn) uzun olmalı
const DEADLINE_MS = Number(process.env.SPECIES_INFO_GRPC_TIMEOUT_MS || 12000);
const PROTO_PATH = path.join(__dirname, '..', '..', '..', 'contracts', 'species_info.proto');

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
    const { SpeciesInfoService } = grpc.loadPackageDefinition(definition).floraguard.speciesinfo;
    client = new SpeciesInfoService(SPECIES_INFO_GRPC_URL, grpc.credentials.createInsecure());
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
    case grpc.status.FAILED_PRECONDITION:
      return httpError(error.details, 422);
    case grpc.status.UNAVAILABLE:
    case grpc.status.DEADLINE_EXCEEDED:
      return httpError('Tür bilgisi servisine şu an ulaşılamıyor. Kayıtlı türlerle devam edebilirsin.', 503);
    default:
      return httpError('Tür bilgisi servisi hata döndürdü. Kayıtlı türlerle devam edebilirsin.', 502);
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
  searchSpecies: (query) => callRpc('SearchSpecies', { query }),
  getSpecies: (externalId) => callRpc('GetSpecies', { external_id: externalId }),
};
