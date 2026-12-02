const speciesRepository = require('../repositories/speciesRepository');

async function getAllSpecies() {
  return speciesRepository.findAllSpecies();
}

async function getSpeciesById(id) {
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    const err = new Error('Geçersiz tür ID değeri.');
    err.statusCode = 400;
    throw err;
  }

  const speciesItem = await speciesRepository.findSpeciesById(numericId);
  if (!speciesItem) {
    const err = new Error('Bitki türü bulunamadı.');
    err.statusCode = 404;
    throw err;
  }

  return speciesItem;
}

module.exports = {
  getAllSpecies,
  getSpeciesById,
};