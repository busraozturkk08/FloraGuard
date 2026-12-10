<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import AuthShell from '@/components/AuthShell.vue'

const auth = useAuthStore()
const router = useRouter()
const fullName = ref('')
const email = ref('')
const password = ref('')
const error = ref('')
const loading = ref(false)

async function submit() {
  error.value = ''
  loading.value = true
  try {
    await auth.register(fullName.value, email.value, password.value)
    router.push({ name: 'ana-sayfa' })
  } catch (e) {
    error.value = e.userMessage || 'Kayıt oluşturulamadı.'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <AuthShell promo="Bitkilerinin bakımına bugün başla">
    <div><h1>Kayıt Ol</h1><div class="sub">Birkaç bilgiyle hesabını oluştur.</div></div>
    <form style="display:contents" @submit.prevent="submit">
      <div v-if="error" class="err" role="alert">{{ error }}</div>
      <div class="field"><label for="ad">Ad Soyad</label><input id="ad" v-model="fullName" class="inp" type="text" placeholder="Ayşe Yılmaz" required /></div>
      <div class="field"><label for="email">E-posta</label><input id="email" v-model="email" class="inp" type="email" placeholder="ayse@ornek.com" required /></div>
      <div class="field"><label for="sifre">Şifre</label><input id="sifre" v-model="password" class="inp" type="password" placeholder="En az 6 karakter" minlength="6" required /></div>
      <button class="btn" style="width:100%" :disabled="loading">{{ loading ? 'Oluşturuluyor…' : 'Hesap Oluştur' }}</button>
    </form>
    <div class="sub" style="text-align:center">Zaten hesabın var mı? <RouterLink to="/giris" class="lnk">Giriş yap</RouterLink></div>
  </AuthShell>
</template>
