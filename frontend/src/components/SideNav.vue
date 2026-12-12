<script setup>
import { computed } from 'vue'
import { useAuthStore } from '@/stores/auth'
import AppIcon from './AppIcon.vue'

const auth = useAuthStore()

const home = { to: '/', label: 'Ana Sayfa', icon: 'home', exact: true }
const userItems = [
  { to: '/bitkilerim', label: 'Bitkilerim', icon: 'leaf' },
  { to: '/sulama-takvimi', label: 'Sulama Takvimi', icon: 'calendar' },
  { to: '/hava', label: 'Hava Durumu', icon: 'cloud' },
  { to: '/teshis', label: 'Teşhis', icon: 'plus' },
  { to: '/bitki-tanima', label: 'Bitki Tanıma', icon: 'camera' },
]
const adminItems = [
  { to: '/yonetici/turler', label: 'Bitki Türleri', icon: 'leaf' },
  { to: '/yonetici/hastaliklar', label: 'Hastalıklar', icon: 'book' },
  { to: '/yonetici/belirtiler', label: 'Belirtiler', icon: 'plus' },
  { to: '/yonetici/eslesmeler', label: 'Eşleşmeler', icon: 'link' },
  { to: '/yonetici/istatistikler', label: 'İstatistikler', icon: 'chart' },
]
// Rol bazlı menü: misafir, kullanıcı, yönetici
const items = computed(() => (auth.role === 'user' ? userItems : []))
const showAdmin = computed(() => auth.role === 'admin')
</script>

<template>
  <aside class="side">
    <div class="logo"><AppIcon name="leaf" :size="26" /><span class="lbl">FloraGuard</span></div>
    <RouterLink :to="home.to" :title="home.label" active-class="" exact-active-class="on">
      <AppIcon :name="home.icon" /><span class="lbl">{{ home.label }}</span>
    </RouterLink>
    <RouterLink v-for="it in items" :key="it.to" :to="it.to" :title="it.label" active-class="on">
      <AppIcon :name="it.icon" /><span class="lbl">{{ it.label }}</span>
    </RouterLink>
    <template v-if="showAdmin">
      <div class="sep">Yönetici Paneli</div>
      <RouterLink v-for="it in adminItems" :key="it.to" :to="it.to" :title="it.label" active-class="on">
        <AppIcon :name="it.icon" /><span class="lbl">{{ it.label }}</span>
      </RouterLink>
    </template>
    <div v-if="!auth.isLoggedIn" class="hint">Tüm özellikler için giriş yap veya kayıt ol.</div>
  </aside>
</template>
