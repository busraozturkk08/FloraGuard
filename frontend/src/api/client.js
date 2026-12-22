// Arayüzün backend'e (Gateway) açılan TEK kapısı.
// Gateway adresi değişirse sadece VITE_API_URL değişir, ekranlara dokunulmaz.
import axios from 'axios'

const TOKEN_KEY = 'fg_token'

const http = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000/api',
  timeout: 15000,
})

http.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

http.interceptors.response.use(
  (res) => res,
  (err) => {
    const status = err.response?.status
    if (!err.response) {
      err.userMessage = 'Sunucuya ulaşılamadı. Backend çalışıyor mu kontrol et.'
    } else if (err.response.data?.message) {
      err.userMessage = err.response.data.message
    } else {
      err.userMessage = 'Beklenmeyen bir hata oluştu. Lütfen tekrar dene.'
    }
    // Oturum süresi dolduysa (giriş isteği hariç) girişe gönder
    if (status === 401 && !err.config.url.includes('/users/login')) {
      localStorage.removeItem(TOKEN_KEY)
      localStorage.removeItem('fg_user')
      localStorage.setItem('fg_flash', 'Oturum süren doldu, lütfen tekrar giriş yap.')
      if (window.location.pathname !== '/giris') window.location.href = '/giris'
    }
    return Promise.reject(err)
  },
)

// Gateway'in sunduğu dosyanın tam adresi: "uploads/x.jpg" -> "http://localhost:3000/uploads/x.jpg"
export const dosyaAdresi = (yol) => `${http.defaults.baseURL.replace(/\/api\/?$/, '')}/${yol}`

// Backend cevapları { success, data } biçiminde; data'yı çıkarır
const unwrap = (res) => res.data?.data ?? res.data

export const authApi = {
  login: (email, password) => http.post('/users/login', { email, password }).then(unwrap),
  register: (full_name, email, password) =>
    http.post('/users', { full_name, email, password }).then(unwrap),
  updateProfile: (body) => http.put('/users/me', body).then(unwrap),
  changePassword: (current_password, new_password) => http.put('/users/me/password', { current_password, new_password }),
}

export const plantsApi = {
  get: (id) => http.get(`/plants/${id}`).then(unwrap),
  // PATCH /plants/:id  { nickname?, location_id?, watering_interval_days? }
  update: (id, body) => http.patch(`/plants/${id}`, body).then(unwrap),
  remove: (id) => http.delete(`/plants/${id}`).then(unwrap),
  // B-05: bitkinin fotoğrafı; güncel bitkiyi döner
  setPhoto: (id, image_base64) => http.put(`/plants/${id}/photo`, { image_base64 }, { timeout: 60000 }).then(unwrap),
  removePhoto: (id) => http.delete(`/plants/${id}/photo`).then(unwrap),
  updateInterval: (id, days) => http.patch(`/plants/${id}`, { watering_interval_days: days }).then(unwrap),
  list: () => http.get('/plants').then(unwrap),
  create: (payload) => http.post('/plants', payload).then(unwrap),
  needingWater: (userId) => http.get(`/plants/needing-water/${userId}`).then(unwrap),
}

export const speciesApi = {
  list: () => http.get('/species').then(unwrap),
  // T-03: önce veritabanında arar, yoksa Perenual'a sorar. { source: 'database' | 'perenual' | 'mock', results }
  search: (q, external = false) => http.get('/species/search', { params: { q, ...(external ? { external: 1 } : {}) } }).then(unwrap),
  // Perenual'daki türü kataloğumuza ekler; resmi de indirdiği için süre uzun. { created, source, species }
  import: (external_id) => http.post('/species/import', { external_id }, { timeout: 45000 }).then(unwrap),
}

export const locationsApi = {
  list: () => http.get('/locations').then(unwrap),
  create: (payload) => http.post('/locations', payload).then(unwrap),
}

// Bugün sulanacaklar + yağmur yüzünden ertelenenler (kural Gateway'de: dailyPlanService.js)
export const dailyPlanApi = {
  get: () => http.get('/daily-plan').then(unwrap),
}

export const speciesDiseasesApi = {
  bySpecies: (speciesId) => http.get(`/species-diseases/species/${speciesId}`).then(unwrap),
}

export const riskApi = {
  plantForecast: (plantId) => http.get(`/risk/plants/${plantId}/forecast`).then(unwrap),
}

export const diagnosisApi = {
  history: (plantId) => http.get(`/symptom-diagnosis/plants/${plantId}/history`).then(unwrap),
}

// Belirtiyle teşhis (Gateway -> SOAP Teşhis Servisi)
export const symptomApi = {
  list: () => http.get('/symptom-diagnosis/symptoms').then(unwrap),
  diagnose: (payload) => http.post('/symptom-diagnosis/diagnose', payload).then(unwrap),
  solution: (diseaseId) => http.get(`/symptom-diagnosis/diseases/${diseaseId}/solution`).then(unwrap),
  save: (payload) => http.post('/symptom-diagnosis/save', payload).then(unwrap),
}

// Fotoğraflı tanıma ve teşhis (Gateway -> Tanıma Servisi). Plant.id yavaş olabilir, süre uzun.
export const photoApi = {
  identify: (image_base64) => http.post('/identifications', { image_base64 }, { timeout: 60000 }).then(unwrap),
  diagnose: (user_plant_id, image_base64) =>
    http.post('/diagnoses', { user_plant_id, image_base64, source: 'photo' }, { timeout: 60000 }).then(unwrap),
}

export const reminderApi = {
  list: () => http.get('/reminders').then(unwrap),
}

export const wateringApi = {
  list: () => http.get('/watering-logs').then(unwrap),
  // amount_ml backend'de zorunlu
  create: (payload) => http.post('/watering-logs', payload).then(unwrap),
}

export const weatherApi = {
  forecast: (city) => http.get('/weather/forecast', { params: { city } }).then(unwrap),
}

// "Bu uç backend'de henüz yok" durumunu (404/405 ve mesajsız) anlar
export const hazirDegil = (e) => [404, 405].includes(e.response?.status) && !e.response?.data?.message
export const hataMesaji = (e, ozellik) =>
  hazirDegil(e) ? `${ozellik} için backend ucu henüz hazır değil.` : e.userMessage

// Yönetici ekranları
export const adminApi = {
  diseases: () => http.get('/diseases').then(unwrap),
  speciesDiseases: () => http.get('/species-diseases').then(unwrap),
  linkSpeciesDisease: (species_id, disease_id) => http.post('/species-diseases', { species_id, disease_id }).then(unwrap),
  unlinkSpeciesDisease: (species_id, disease_id) =>
    http.delete('/species-diseases', { data: { species_id, disease_id } }).then(unwrap),
  diseaseSymptoms: () => http.get('/disease-symptoms').then(unwrap),
  linkDiseaseSymptom: (disease_id, symptom_id) => http.post('/disease-symptoms', { disease_id, symptom_id }).then(unwrap),
  unlinkDiseaseSymptom: (disease_id, symptom_id) =>
    http.delete('/disease-symptoms', { data: { disease_id, symptom_id } }).then(unwrap),
  users: () => http.get('/users').then(unwrap),
  diagnoses: () => http.get('/diagnoses').then(unwrap),
  // POST /species  veya  PUT /species/:id
  saveSpecies: (id, body) => (id ? http.put(`/species/${id}`, body) : http.post('/species', body)).then(unwrap),
  // Perenual'dan gelen türü "kontrol edildi" yapar (needs_review: false)
  reviewSpecies: (id) => http.patch(`/species/${id}/review`).then(unwrap),
  // POST /diseases  veya  PUT /diseases/:id
  saveDisease: (id, body) => (id ? http.put(`/diseases/${id}`, body) : http.post('/diseases', body)).then(unwrap),
  removeDisease: (id) => http.delete(`/diseases/${id}`).then(unwrap),
  // POST /symptom-diagnosis/symptoms  ve  DELETE /symptom-diagnosis/symptoms/:id
  addSymptom: (body) => http.post('/symptom-diagnosis/symptoms', body).then(unwrap),
  removeSymptom: (id) => http.delete(`/symptom-diagnosis/symptoms/${id}`).then(unwrap),
}

export default http
