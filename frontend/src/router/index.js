import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import AppLayout from '@/layouts/AppLayout.vue'

// Henüz kodlanmamış ekranlar için geçici sayfa
const Placeholder = () => import('@/views/PlaceholderView.vue')

const user = { requiresAuth: true, role: 'user' }
const admin = { requiresAuth: true, role: 'admin' }

const routes = [
  { path: '/giris', name: 'giris', component: () => import('@/views/GirisView.vue'), meta: { guestOnly: true, title: 'Giriş Yap' } },
  { path: '/kayit', name: 'kayit', component: () => import('@/views/KayitView.vue'), meta: { guestOnly: true, title: 'Kayıt Ol' } },
  {
    path: '/',
    component: AppLayout,
    children: [
      { path: '', name: 'ana-sayfa', component: () => import('@/views/AnaSayfaView.vue'), meta: { title: 'Ana Sayfa' } },
      { path: 'ara', name: 'ara', component: () => import('@/views/AramaView.vue'), meta: { title: 'Arama' } },

      { path: 'bitkilerim', name: 'bitkilerim', component: () => import('@/views/BitkilerimView.vue'), meta: { ...user, title: 'Bitkilerim', req: 'B-02, B-06, B-08' } },
      { path: 'bitkilerim/yeni', name: 'bitki-ekle', component: () => import('@/views/BitkiEkleView.vue'), meta: { ...user, title: 'Bitki Ekle', req: 'B-01, T-01, S-01' } },
      { path: 'bitkilerim/:id/duzenle', name: 'bitki-duzenle', component: () => import('@/views/BitkiDuzenleView.vue'), meta: { ...user, title: 'Bitki Düzenle' } },
      { path: 'bitkilerim/:id', name: 'bitki-detay', component: () => import('@/views/BitkiDetayView.vue'), meta: { ...user, title: 'Bitki Detay', req: 'S-05, D-06, D-08' } },
      { path: 'sulama-takvimi', name: 'sulama', component: () => import('@/views/SulamaView.vue'), meta: { ...user, title: 'Sulama Takvimi', req: 'S-01..S-07' } },
      { path: 'profil', name: 'profil', component: () => import('@/views/ProfilView.vue'), meta: { requiresAuth: true, title: 'Profil', req: 'K-07' } },
      { path: 'hava', name: 'hava', component: () => import('@/views/HavaView.vue'), meta: { ...user, title: 'Hava Durumu', req: 'H-01..H-05' } },
      { path: 'teshis', name: 'teshis', component: () => import('@/views/TeshisView.vue'), meta: { ...user, title: 'Teşhis', req: 'D-01..D-08' } },
      { path: 'bitki-tanima', name: 'tanima', component: () => import('@/views/BitkiTanimaView.vue'), meta: { ...user, title: 'Bitki Tanıma', req: 'N-01, N-02, N-04' } },

      { path: 'yonetici/turler', name: 'y-turler', component: () => import('@/views/YoneticiTurlerView.vue'), meta: { ...admin, title: 'Bitki Türleri', req: 'Y-01' } },
      { path: 'yonetici/hastaliklar', name: 'y-hastaliklar', component: () => import('@/views/YoneticiHastaliklarView.vue'), meta: { ...admin, title: 'Hastalıklar', req: 'Y-02' } },
      { path: 'yonetici/belirtiler', name: 'y-belirtiler', component: () => import('@/views/YoneticiBelirtilerView.vue'), meta: { ...admin, title: 'Belirtiler', req: 'Y-02' } },
      { path: 'yonetici/eslesmeler', name: 'y-eslesmeler', component: () => import('@/views/YoneticiEslesmelerView.vue'), meta: { ...admin, title: 'Eşleşmeler', req: 'Y-03' } },
      { path: 'yonetici/istatistikler', name: 'y-istatistik', component: () => import('@/views/YoneticiIstatistikView.vue'), meta: { ...admin, title: 'İstatistikler', req: 'Y-04' } },
      { path: ':pathMatch(.*)*', name: 'bulunamadi', component: () => import('@/views/NotFoundView.vue'), meta: { title: 'Sayfa bulunamadı' } },
    ],
  },
]

const router = createRouter({ history: createWebHistory(), routes })

router.beforeEach((to) => {
  const auth = useAuthStore()
  if (to.meta.guestOnly && auth.isLoggedIn) return { name: 'ana-sayfa' }
  if (to.meta.requiresAuth && !auth.isLoggedIn) return { name: 'giris', query: { yonlendir: to.fullPath } }
  if (to.meta.role && auth.role !== to.meta.role) return { name: 'ana-sayfa' } // Y-05: rol ayrımı
})

// Sekme başlığı: "Bitkilerim · FloraGuard"
router.afterEach((to) => {
  document.title = to.meta.title ? `${to.meta.title} · FloraGuard` : 'FloraGuard'
})

export default router
