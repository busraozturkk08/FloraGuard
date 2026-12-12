// Gateway -> Teşhis Servisi (SOAP) istemcisi
// WSDL servis çalışırken adresinden okunur: DIAGNOSIS_SOAP_URL + '?wsdl'
const soap = require('soap');

const DIAGNOSIS_SOAP_URL = process.env.DIAGNOSIS_SOAP_URL || 'http://localhost:4002/soap/diagnosis';
const TIMEOUT_MS = Number(process.env.DIAGNOSIS_SOAP_TIMEOUT_MS || 8000);

let clientPromise = null;

function httpError(message, statusCode) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

function getClient() {
  if (!clientPromise) {
    clientPromise = soap
      .createClientAsync(`${DIAGNOSIS_SOAP_URL}?wsdl`, { endpoint: DIAGNOSIS_SOAP_URL })
      .catch((error) => {
        clientPromise = null; // servis sonradan açılırsa tekrar denensin
        throw error;
      });
  }
  return clientPromise;
}

// SOAP Fault ya da bağlantı hatasını HTTP hatasına çevirir
function mapSoapError(error) {
  const fault = error && error.root && error.root.Envelope && error.root.Envelope.Body
    ? error.root.Envelope.Body.Fault
    : null;
  if (fault) {
    const status = error.response && error.response.status ? error.response.status : 400;
    return httpError(fault.faultstring || 'Teşhis servisi hata döndürdü.', status >= 500 ? 502 : status);
  }
  return httpError('Teşhis servisine şu an ulaşılamıyor.', 503);
}

async function call(operation, args) {
  let client;
  try {
    client = await getClient();
  } catch (error) {
    throw httpError('Teşhis servisine şu an ulaşılamıyor.', 503);
  }
  try {
    const [result] = await client[`${operation}Async`](args, { timeout: TIMEOUT_MS });
    return result || {};
  } catch (error) {
    throw mapSoapError(error);
  }
}

module.exports = { call };
