<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import AuthShell from '@/components/AuthShell.vue'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()
const email = ref('')
const password = ref('')
const error = ref('')
const loading = ref(false)
// Oturum süresi dolduğunda client.js buraya bir mesaj bırakır
const bilgi = ref(localStorage.getItem('fg_flash') || '')
localStorage.removeItem('fg_flash')

async function submit() {
  error.value = ''
  loading.value = true
  try {
    await auth.login(email.value, password.value)
    router.push(route.query.yonlendir || { name: 'ana-sayfa' })
  } catch (e) {
    error.value = e.userMessage || 'Giriş yapılamadı.'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <AuthShell promo="Tekrar hoş geldin">
    <div><h1>Giriş Yap</h1><div class="sub">Hesabına giriş yap.</div></div>
    <form style="display:contents" @submit.prevent="submit">
      <div v-if="bilgi" class="info" role="status">{{ bilgi }}</div>
      <div v-if="error" class="err" role="alert">{{ error }}</div>
      <div class="field"><label for="email">E-posta</label><input id="email" v-model="email" class="inp" type="email" placeholder="ornek@mail.com" required /></div>
      <div class="field"><label for="sifre">Şifre</label><input id="sifre" v-model="password" class="inp" type="password" placeholder="Şifren" required /></div>
      <button class="btn" style="width:100%" :disabled="loading">{{ loading ? 'Giriş yapılıyor…' : 'Giriş Yap' }}</button>
    </form>
    <div class="sub" style="text-align:center">Hesabın yok mu? <RouterLink to="/kayit" class="lnk">Kayıt ol</RouterLink></div>
    <div class="sub" style="text-align:center"><RouterLink to="/">Ana Sayfa'ya dön</RouterLink></div>
  </AuthShell>
</template>
