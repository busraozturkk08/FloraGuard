<script setup>
import { ref } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { authApi } from '@/api/client'

const auth = useAuthStore()

// ---- Profil bilgileri ----
const adSoyad = ref(auth.user.full_name)
const eposta = ref(auth.user.email)
const profilSifre = ref('')
const profilHata = ref('')
const profilMesaj = ref('')
const profilBusy = ref(false)

async function profilKaydet() {
  profilHata.value = profilMesaj.value = ''
  profilBusy.value = true
  try {
    await auth.updateProfile({ full_name: adSoyad.value, email: eposta.value, current_password: profilSifre.value })
    profilSifre.value = ''
    profilMesaj.value = 'Profil bilgilerin güncellendi.'
  } catch (e) {
    profilHata.value = e.userMessage
  } finally {
    profilBusy.value = false
  }
}

// ---- Şifre ----
const mevcut = ref('')
const yeni = ref('')
const tekrar = ref('')
const sifreHata = ref('')
const sifreMesaj = ref('')
const sifreBusy = ref(false)

async function sifreKaydet() {
  sifreHata.value = sifreMesaj.value = ''
  if (yeni.value !== tekrar.value) return (sifreHata.value = 'Yeni şifreler birbiriyle aynı değil.')
  sifreBusy.value = true
  try {
    await authApi.changePassword(mevcut.value, yeni.value)
    mevcut.value = yeni.value = tekrar.value = ''
    sifreMesaj.value = 'Şifren değiştirildi.'
  } catch (e) {
    sifreHata.value = e.userMessage
  } finally {
    sifreBusy.value = false
  }
}
</script>

<template>
  <div class="top"><div><h1>Profil</h1><div class="sub">Hesap bilgilerini ve şifreni güncelle.</div></div></div>

  <div class="grid2">
    <form class="card" style="display:flex;flex-direction:column;gap:14px" @submit.prevent="profilKaydet">
      <h2 style="margin:0">Profil bilgileri</h2>
      <div class="field"><label for="pad">Ad Soyad</label><input id="pad" v-model="adSoyad" class="inp" type="text" maxlength="100" autocomplete="name" required /></div>
      <div class="field"><label for="pep">E-posta</label><input id="pep" v-model="eposta" class="inp" type="email" maxlength="150" autocomplete="email" required /></div>
      <div class="field"><label for="psf">Mevcut şifre</label><input id="psf" v-model="profilSifre" class="inp" type="password" autocomplete="current-password" required /></div>
      <div v-if="profilHata" class="err" role="alert">{{ profilHata }}</div>
      <div v-if="profilMesaj" class="info" role="status">{{ profilMesaj }}</div>
      <div><button class="btn" :disabled="profilBusy">{{ profilBusy ? 'Kaydediliyor…' : 'Kaydet' }}</button></div>
    </form>

    <form id="sifre" class="card" style="display:flex;flex-direction:column;gap:14px" @submit.prevent="sifreKaydet">
      <h2 style="margin:0">Şifre değiştir</h2>
      <div class="field"><label for="sm">Mevcut şifre</label><input id="sm" v-model="mevcut" class="inp" type="password" autocomplete="current-password" required /></div>
      <div class="field"><label for="sy">Yeni şifre</label><input id="sy" v-model="yeni" class="inp" type="password" placeholder="En az 6 karakter" minlength="6" autocomplete="new-password" required /></div>
      <div class="field"><label for="st">Yeni şifre (tekrar)</label><input id="st" v-model="tekrar" class="inp" type="password" minlength="6" autocomplete="new-password" required /></div>
      <div v-if="sifreHata" class="err" role="alert">{{ sifreHata }}</div>
      <div v-if="sifreMesaj" class="info" role="status">{{ sifreMesaj }}</div>
      <div><button class="btn" :disabled="sifreBusy">{{ sifreBusy ? 'Değiştiriliyor…' : 'Şifreyi Değiştir' }}</button></div>
    </form>
  </div>
</template>
