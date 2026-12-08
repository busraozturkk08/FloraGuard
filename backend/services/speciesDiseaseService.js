const speciesDiseaseRepository = require('../repositories/speciesDiseaseRepository');

function parsePositiveInt(value, fieldName) {
  const num = Number(value);
  if (!Number.isInteger(num) || num <= 0) {
    const err = new Error(`Geçerli bir ${fieldName} girilmelidir.`);
    err.statusCode = 400;
    throw err;
  }
  return num;
}

function parseFiniteNumber(value, fieldName) {
  if (value === undefined || value === null || value === '') {
    const err = new Error(`Geçerli bir ${fieldName} değeri girilmelidir.`);
    err.statusCode = 400;
    throw err;
  }
  const num = Number(value);
  if (Number.isNaN(num) || !Number.isFinite(num)) {
    const err = new Error(`Geçerli bir ${fieldName} değeri girilmelidir.`);
    err.statusCode = 400;
    throw err;
  }
  return num;
}

async function getAllSpeciesDiseases() {
  return speciesDiseaseRepository.findAllSpeciesDiseases();
}

async function getDiseasesForSpecies(speciesId) {
  const parsedSpeciesId = parsePositiveInt(speciesId, 'species_id');
  return speciesDiseaseRepository.findDiseasesBySpeciesId(parsedSpeciesId);
}

async function getDiseaseRisksForSpecies(speciesId, temp, humidity) {
  const parsedSpeciesId = parsePositiveInt(speciesId, 'species_id');
  const parsedTemp = parseFiniteNumber(temp, 'temp');
  const parsedHumidity = parseFiniteNumber(humidity, 'humidity');

  return speciesDiseaseRepository.evaluateDiseaseRisksBySpeciesId(
    parsedSpeciesId,
    parsedTemp,
    parsedHumidity
  );
}

async function linkSpeciesAndDisease(payload) {
  const speciesId = parsePositiveInt(payload.species_id, 'species_id');
  const diseaseId = parsePositiveInt(payload.disease_id, 'disease_id');

  return speciesDiseaseRepository.createSpeciesDisease({
    species_id: speciesId,
    disease_id: diseaseId,
  });
}

async function unlinkSpeciesAndDisease(payload) {
  const speciesId = parsePositiveInt(payload.species_id, 'species_id');
  const diseaseId = parsePositiveInt(payload.disease_id, 'disease_id');

  const deleted = await speciesDiseaseRepository.deleteSpeciesDisease({
    species_id: speciesId,
    disease_id: diseaseId,
  });

  if (!deleted) {
    const err = new Error('Belirtilen tür-hastalık eşleşmesi bulunamadı.');
    err.statusCode = 404;
    throw err;
  }

  return deleted;
}

module.exports = {
  getAllSpeciesDiseases,
  getDiseasesForSpecies,
  getDiseaseRisksForSpecies,
  linkSpeciesAndDisease,
  unlinkSpeciesAndDisease,
};