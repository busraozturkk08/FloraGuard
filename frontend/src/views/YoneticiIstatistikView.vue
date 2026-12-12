<script setup>
import { ref, computed, onMounted } from 'vue'
import { plantsApi, adminApi } from '@/api/client'
import { gunFarki } from '@/utils/format'

const kullanicilar = ref([])
const bitkiler = ref([])
const teshisler = ref([])
const hastaliklar = ref([])
const loading = ref(true)
const error = ref('')

async function yukle() {
  loading.value = true
  error.value = ''
  try {
    const [u, p, t, h] = await Promise.all([adminApi.users(), plantsApi.list(), adminApi.diagnoses(), adminApi.diseases()])
    kullanicilar.value = u.filter((x) => x.role === 'user')
    bitkiler.value = p.filter((x) => x.is_active !== false)
    teshisler.value = t
    hastaliklar.value = h
  } catch (e) {
    error.value = e.userMessage
  } finally {
    loading.value = false
  }
}
const ort = computed(() =>
  kullanicilar.value.length ? (bitkiler.value.length / kullanicilar.value.length).toLocaleString('tr-TR', { maximumFractionDigits: 1 }) : '0',
)
const geciken = computed(() => bitkiler.value.filter((p) => { const f = gunFarki(p.next_watering_date); return f !== null && f < 0 }).length)
const hicSulanmayan = computed(() => bitkiler.value.filter((p) => !p.last_watered_at).length)

function topla(dizi, anahtar, n = 5) {
  const m = {}
  dizi.forEach((x) => { const k = anahtar(x); if (k) m[k] = (m[k] || 0) + 1 })
  const sirali = Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, n)
  const en = sirali[0]?.[1] || 1
  return sirali.map(([ad, sayi]) => ({ ad, sayi, genislik: Math.round((sayi / en) * 100) }))
}
const enSikHastalik = computed(() => {
  const ad = Object.fromEntries(hastaliklar.value.map((h) => [h.id, h.name]))
  return topla(teshisler.value.filter((t) => t.status === 'diagnosed'), (t) => ad[t.disease_id])
})
const enCokTur = computed(() => topla(bitkiler.value, (p) => p.species_name))
onMounted(yukle)
</script>

<template>
  <div class="top"><div><h1>İstatistikler</h1><div class="sub">Sistem özeti.</div></div></div>
  <div v-if="loading" class="sub">Yükleniyor…</div>
  <div v-else-if="error" class="err" role="alert">{{ error }} <button class="btn2" style="margin-left:8px;min-height:36px" @click="yukle">Tekrar dene</button></div>
  <template v-else>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:20px">
      <div class="card"><div class="sub">Kullanıcı sayısı</div><div style="font-size:32px;font-weight:700">{{ kullanicilar.length }}</div></div>
      <div class="card"><div class="sub">Toplam bitki</div><div style="font-size:32px;font-weight:700">{{ bitkiler.length }}</div></div>
      <div class="card"><div class="sub">Kullanıcı başına bitki (ort.)</div><div style="font-size:32px;font-weight:700">{{ ort }}</div></div>
      <div class="card"><div class="sub">Sulaması geciken bitki</div><div style="font-size:32px;font-weight:700">{{ geciken }}</div></div>
      <div class="card"><div class="sub">Hiç sulanmamış bitki</div><div style="font-size:32px;font-weight:700">{{ hicSulanmayan }}</div></div>
    </div>
    <div class="grid2">
      <div class="card"><h2>En sık görülen hastalıklar</h2>
        <div v-for="r in enSikHastalik" :key="r.ad" style="margin-bottom:14px"><div style="display:flex;justify-content:space-between;font-size:14px"><span>{{ r.ad }}</span><b>{{ r.sayi }}</b></div><div class="bar"><i :style="{ width: r.genislik + '%' }"></i></div></div>
        <div v-if="!enSikHastalik.length" class="sub">Henüz teşhis kaydı yok.</div></div>
      <div class="card"><h2>En çok eklenen türler</h2>
        <div v-for="r in enCokTur" :key="r.ad" style="margin-bottom:14px"><div style="display:flex;justify-content:space-between;font-size:14px"><span>{{ r.ad }}</span><b>{{ r.sayi }}</b></div><div class="bar"><i :style="{ width: r.genislik + '%' }"></i></div></div>
        <div v-if="!enCokTur.length" class="sub">Henüz bitki yok.</div></div>
    </div>
    <div class="note">Bu sayılar şimdilik tarayıcıda hesaplanıyor. Backend'e istatistik ucu eklenince oradan alınacak.</div>
  </template>
</template>
