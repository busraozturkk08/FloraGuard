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
      if (window.location.pathname !== '/giris') window.location.href = '/giris'
    }
    return Promise.reject(err)
  },
)

// Backend cevapları { success, data } biçiminde; data'yı çıkarır
const unwrap = (res) => res.data?.data ?? res.data

export const authApi = {
  login: (email, password) => http.post('/users/login', { email, password }).then(unwrap),
  register: (full_name, email, password) =>
    http.post('/users', { full_name, email, password }).then(unwrap),
}

export const plantsApi = {
  list: () => http.get('/plants').then(unwrap),
  create: (payload) => http.post('/plants', payload).then(unwrap),
  needingWater: (userId) => http.get(`/plants/needing-water/${userId}`).then(unwrap),
}

export const speciesApi = {
  list: () => http.get('/species').then(unwrap),
}

export const locationsApi = {
  list: () => http.get('/locations').then(unwrap),
  create: (payload) => http.post('/locations', payload).then(unwrap),
}

export const wateringApi = {
  // amount_ml backend'de zorunlu
  create: (payload) => http.post('/watering-logs', payload).then(unwrap),
}

export const weatherApi = {
  forecast: (city) => http.get('/weather/forecast', { params: { city } }).then(unwrap),
}

export default http
