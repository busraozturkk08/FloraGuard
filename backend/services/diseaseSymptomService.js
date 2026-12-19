// Hastalık-belirti eşleşmeleri (Y-03). Teşhis Servisi (SOAP) adayları bu tablodan bulur;
// hiçbir hastalığa bağlanmamış belirti teşhis sonucunu etkilemez.
const diseaseSymptomRepository = require('../repositories/diseaseSymptomRepository');
const { httpError, parsePositiveId } = require('./plantAccess');

function parseLink(payload) {
  return {
    disease_id: parsePositiveId(payload?.disease_id, 'disease_id'),
    symptom_id: parsePositiveId(payload?.symptom_id, 'symptom_id'),
  };
}

async function listLinks() {
  return diseaseSymptomRepository.findAll();
}

async function link(payload) {
  return diseaseSymptomRepository.create(parseLink(payload));
}

async function unlink(payload) {
  const deleted = await diseaseSymptomRepository.remove(parseLink(payload));
  if (!deleted) throw httpError('Belirtilen hastalık-belirti eşleşmesi bulunamadı.', 404);
  return deleted;
}

module.exports = { listLinks, link, unlink };
