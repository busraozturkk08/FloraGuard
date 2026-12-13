<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { plantsApi, speciesApi, adminApi } from '@/api/client'
import { isikMetni } from '@/utils/format'

const route = useRoute()
const auth = useAuthStore()
const plants = ref([])
const turler = ref([])
const hastaliklar = ref([])
const loading = ref(true)
const error = ref('')

const q = computed(() => String(route.query.q || '').trim())
const norm = (s) => String(s || '').toLocaleLowerCase('tr-TR')
const eslesir = (...alanlar) => {
  const k = norm(q.value)
  return !!k && alanlar.some((a) => norm(a).includes(k))
}
const kisalt = (s, n = 140) => (s && s.length > n ? s.slice(0, n).trim() + '…' : s || '')

const bitkiSonuc = computed(() => plants.value.filter((p) => eslesir(p.nickname, p.species_name, p.location_name)).slice(0, 12))
const turSonuc = computed(() => turler.value.filter((t) => eslesir(t.common_name, t.scientific_name)).slice(0, 12))
const hastalikSonuc = computed(() => hastaliklar.value.filter((h) => eslesir(h.name, h.symptoms)).slice(0, 12))
const toplam = computed(() => bitkiSonuc.value.length + turSonuc.value.length + hastalikSonuc.value.length)

onMounted(async () => {
  const istekler = [speciesApi.list(), adminApi.diseases()]
  if (auth.role === 'user') istekler.push(plantsApi.list())
  const [t, h, p] = await Promise.allSettled(istekler)
  if (t.status === 'fulfilled') turler.value = t.value
  if (h.status === 'fulfilled') hastaliklar.value = h.value
  if (p?.status === 'fulfilled') {
    // GEÇİCİ: backend herkesin bitkisini döndürüyor (B-08), ad ile süzülüyor
    plants.value = p.value.filter((x) => x.owner_name === auth.user.full_name && x.is_active !== false)
  }
  if (t.status === 'rejected' && h.status === 'rejected') error.value = t.reason?.userMessage || 'Arama verisi alınamadı.'
  loading.value = false
})
</script>

<template>
  <div class="top">
    <div>
      <h1>Arama</h1>
      <div v-if="q" class="sub">“{{ q }}” için {{ loading ? '…' : toplam }} sonuç</div>
      <div v-else class="sub">Üstteki kutuya bir bitki, tür ya da hastalık adı yazıp Enter'a bas.</div>
    </div>
  </div>

  <div v-if="loading" class="sub">Yükleniyor…</div>
  <div v-else-if="error" class="err" role="alert">{{ error }}</div>

  <template v-else-if="q">
    <div v-if="!toplam" class="card"><div class="sub">Aramana uyan bir sonuç bulunamadı.</div></div>

    <div v-if="bitkiSonuc.length" class="card">
      <h2>Bitkilerim</h2>
      <RouterLink v-for="p in bitkiSonuc" :key="p.user_plant_id" :to="`/bitkilerim/${p.user_plant_id}`" style="text-decoration:none;color:inherit" class="row">
        <div><b>{{ p.nickname }}</b><div class="note">{{ p.species_name }}</div></div>
        <span class="badge g">{{ p.location_name }}</span>
      </RouterLink>
    </div>

    <div v-if="turSonuc.length" class="card">
      <h2>Bitki türleri</h2>
      <div v-for="t in turSonuc" :key="t.id" class="row">
        <div><b>{{ t.common_name }}</b><div class="note">{{ t.scientific_name }}</div></div>
        <span class="note" style="text-align:right">Her {{ t.watering_interval_days }} günde bir · {{ isikMetni[t.light_need] || t.light_need }}</span>
      </div>
    </div>

    <div v-if="hastalikSonuc.length" class="card">
      <h2>Hastalıklar</h2>
      <div v-for="h in hastalikSonuc" :key="h.id" class="row" style="align-items:flex-start">
        <div>
          <b>{{ h.name }}</b>
          <div v-if="h.symptoms" class="note" style="margin-top:4px">{{ kisalt(h.symptoms) }}</div>
          <div v-if="h.treatment" style="font-size:14px;margin-top:6px"><b>Çözüm:</b> {{ kisalt(h.treatment) }}</div>
        </div>
      </div>
      <div class="note" style="margin-top:8px">Bu bilgiler tahmindir, kesin karar değildir.</div>
    </div>
  </template>
</template>
