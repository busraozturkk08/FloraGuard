// Tanıma Servisi'nin Plant.id beklemesinden (20 sn) uzun olmalı; yoksa Plant.id cevap verse bile Gateway önce vazgeçer.
const DEFAULT_TIMEOUT_MS = Number(process.env.RAG_TIMEOUT_MS || 25000);

function getRagBaseUrl() {
  const baseUrl = process.env.RAG_SERVICE_URL;
  if (!baseUrl || !baseUrl.trim()) {
    const err = new Error('RAG servis adresi (RAG_SERVICE_URL) yapılandırılmamış.');
    err.statusCode = 503;
    throw err;
  }
  return baseUrl.trim().replace(/\/+$/, '');
}

async function postToRag(endpointPath, payload) {
  const baseUrl = getRagBaseUrl();
  const url = `${baseUrl}${endpointPath.startsWith('/') ? endpointPath : `/${endpointPath}`}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(process.env.RAG_API_KEY ? { 'x-api-key': process.env.RAG_API_KEY } : {}),
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    const text = await response.text();
    let parsed;
    try {
      parsed = text ? JSON.parse(text) : {};
    } catch {
      parsed = { rawText: text };
    }

    if (!response.ok) {
      const err = new Error(
        parsed?.message || `RAG servisi hata döndürdü (HTTP ${response.status}).`
      );
      err.statusCode = response.status >= 500 ? 502 : response.status;
      err.ragResponse = parsed;
      throw err;
    }

    return parsed;
  } catch (error) {
    if (error.statusCode) {
      throw error;
    }
    const isTimeout = error.name === 'AbortError';
    const err = new Error(
      isTimeout
        ? 'RAG analiz servisi zaman aşımına uğradı.'
        : 'RAG analiz servisine ulaşılamıyor.'
    );
    err.statusCode = 503;
    err.cause = error;
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

async function requestPlantIdentification(payload) {
  const path = process.env.RAG_IDENTIFY_PATH || '/api/rag/identify';
  return postToRag(path, payload);
}

async function requestDiseaseDiagnosis(payload) {
  const path = process.env.RAG_DIAGNOSE_PATH || '/api/rag/diagnose';
  return postToRag(path, payload);
}

module.exports = {
  requestPlantIdentification,
  requestDiseaseDiagnosis,
};