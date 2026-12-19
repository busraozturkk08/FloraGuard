<script setup>
import { ref, watch, onMounted, onBeforeUnmount } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useBildirimStore } from '@/stores/bildirim'
import { uyariRozet } from '@/utils/format'
import AppIcon from './AppIcon.vue'

defineEmits(['toggle'])
const auth = useAuthStore()
const bildirim = useBildirimStore()
const router = useRouter()
const route = useRoute()
const q = ref(String(route.query.q || ''))
const acik = ref(false)
const zil = ref(null)

function ara() {
  const k = q.value.trim()
  if (k) router.push({ name: 'ara', query: { q: k } })
}
function cikis() {
  auth.logout()
  bildirim.$reset()
  router.push({ name: 'giris' })
}
function disTiklama(e) {
  if (zil.value && !zil.value.contains(e.target)) acik.value = false
}
function zilAc() {
  acik.value = !acik.value
  if (acik.value) bildirim.yukle()
}

// Arama sayfasında kutu, adres çubuğundaki aramayla senkron kalır
watch(() => route.query.q, (v) => { if (route.name === 'ara') q.value = String(v || '') })
// Sayfa değişince bildirimler (en fazla dakikada bir) yenilenir
watch(() => route.fullPath, () => { acik.value = false; bildirim.yukle() })

onMounted(() => {
  document.addEventListener('click', disTiklama)
  bildirim.yukle()
})
onBeforeUnmount(() => document.removeEventListener('click', disTiklama))
</script>

<template>
  <header class="topbar">
    <button class="hamb" title="Menüyü aç/kapat" aria-label="Menüyü aç/kapat" @click="$emit('toggle')">
      <AppIcon name="menu" />
    </button>
    <form class="srch" role="search" @submit.prevent="ara">
      <AppIcon name="search" />
      <input v-model="q" type="search" aria-label="Ara" placeholder="Bitki, tür veya hastalık ara" />
    </form>

    <div class="right">
      <template v-if="!auth.isLoggedIn">
        <RouterLink to="/giris" class="btn2">Giriş Yap</RouterLink>
        <RouterLink to="/kayit" class="btn">Kayıt Ol</RouterLink>
      </template>
      <template v-else>
        <div ref="zil" class="bellwrap">
          <button class="iconbtn" aria-label="Bildirimler" :aria-expanded="acik" @click="zilAc">
            <AppIcon name="bell" />
            <span v-if="bildirim.sayi" class="dot">{{ bildirim.sayi }}</span>
          </button>
          <div v-if="acik" class="notif" role="dialog" aria-label="Bildirimler">
            <div v-if="bildirim.yukleniyor && !bildirim.yuklendi" class="sub" style="padding:10px 12px">Yükleniyor…</div>
            <template v-else>
              <RouterLink v-if="bildirim.sulama" to="/sulama-takvimi">
                <span class="badge g">Sulama</span>
                <div style="margin-top:4px">Bugün sulanması gereken {{ bildirim.sulama }} bitki var.</div>
              </RouterLink>
              <RouterLink v-for="h in bildirim.hatirlatma" :key="h.key" :to="`/bitkilerim/${h.plantId}`">
                <span class="badge g">Hatırlatma</span>
                <div style="margin-top:4px"><b>{{ h.bitki }}</b>: {{ h.mesaj }}</div>
              </RouterLink>
              <RouterLink v-for="r in bildirim.riskler" :key="r.key" :to="`/bitkilerim/${r.plantId}`">
                <span class="badge o">{{ r.hastalik }} riski</span>
                <div style="margin-top:4px"><b>{{ r.bitki }}</b> · {{ r.zaman }}</div>
              </RouterLink>
              <RouterLink v-for="h in bildirim.hava" :key="h.key" to="/hava">
                <span class="badge" :class="uyariRozet[h.type]?.[0] || 'b'">{{ uyariRozet[h.type]?.[1] || 'Uyarı' }}</span>
                <div style="margin-top:4px"><b>{{ h.zaman }}:</b> {{ h.mesaj }}</div>
              </RouterLink>
              <div v-if="!bildirim.sayi" class="sub" style="padding:10px 12px">Şu an yeni bildirim yok.</div>
              <div class="note" style="padding:6px 12px">Uyarılar tahmindir, kesin değildir.</div>
            </template>
          </div>
        </div>

        <div class="prof">
          <button class="pbtn" aria-haspopup="true">
            <span class="av">{{ auth.initials }}</span>{{ auth.user.full_name }}
            <span class="note">{{ auth.isAdmin ? 'Yönetici' : 'Kullanıcı' }}</span>
          </button>
          <div class="menu">
            <div class="in">
              <div class="mh"><b>{{ auth.user.full_name }}</b><div class="note">{{ auth.user.email }}</div></div>
              <RouterLink to="/profil"><AppIcon name="user" />Profil Bilgileri</RouterLink>
              <RouterLink to="/profil#sifre"><AppIcon name="lock" />Şifre Değiştir</RouterLink>
              <button class="mi out" @click="cikis"><AppIcon name="out" />Çıkış Yap</button>
            </div>
          </div>
        </div>
      </template>
    </div>
  </header>
</template>
