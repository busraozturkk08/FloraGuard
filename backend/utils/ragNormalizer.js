const VALID_DIAGNOSIS_STATUSES = ['diagnosed', 'healthy', 'not_recognized'];
const VALID_IDENTIFICATION_STATUSES = ['identified', 'not_recognized'];

function normalizeConfidence(rawConfidence) {
  if (rawConfidence === undefined || rawConfidence === null || rawConfidence === '') {
    return null;
  }
  let num = Number(rawConfidence);
  if (Number.isNaN(num)) return null;
  if (num > 1 && num <= 100) {
    num = num / 100;
  }
  if (num < 0 || num > 1) return null;
  return Number(num.toFixed(3));
}

function normalizeDiagnosisStatus(rawStatus) {
  if (typeof rawStatus === 'string') {
    const normalized = rawStatus.trim().toLowerCase();
    if (VALID_DIAGNOSIS_STATUSES.includes(normalized)) {
      return normalized;
    }
  }
  return 'diagnosed';
}

function normalizeIdentificationStatus(rawStatus) {
  if (typeof rawStatus === 'string') {
    const normalized = rawStatus.trim().toLowerCase();
    if (VALID_IDENTIFICATION_STATUSES.includes(normalized)) {
      return normalized;
    }
  }
  return 'identified';
}

module.exports = {
  VALID_DIAGNOSIS_STATUSES,
  VALID_IDENTIFICATION_STATUSES,
  normalizeConfidence,
  normalizeDiagnosisStatus,
  normalizeIdentificationStatus,
};