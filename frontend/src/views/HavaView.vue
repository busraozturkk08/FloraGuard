<script setup>
import { ref, onMounted } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { locationsApi, weatherApi } from '@/api/client'
import { gunAdi, tarihEtiketi, uyariMesaji, uyariRozet } from '@/utils/format'

const auth = useAuthStore()
const sehirler = ref([])
const sehir = ref('')
const forecast = ref(null)
const loading = ref(true)
const hata = ref('') // örn. şehir bulunamadı
const servisHatasi = ref(false) // H-05: hava servisi cevap vermiyor

async function yukle() {
  loading.value = true
  hata.value = ''
  servisHatasi.value = false
  try {
    forecast.value = await weatherApi.forecast(sehir.value)
  } catch (e) {
    forecast.value = null
    if (e.response?.status === 404) hata.value = e.userMessage
    else servisHatasi.value = true
  } finally {
    loading.value = false
  }
}

const etiket = (d, i) => (i === 0 ? 'Bugün' : i === 1 ? 'Yarın' : gunAdi(d.date))

onMounted(async () => {
  try {
    const locs = await locationsApi.list()
    sehirler.value = [...new Set(locs.filter((l) => l.user_id === auth.user.id).map((l) => l.city))]
  } catch {
    // konumlar alınamazsa varsayılan şehirle devam edilir
  }
  sehir.value = sehirler.value[0] || 'İstanbul'
  await yukle()
})
</script>

<template>
  <div class="top">
    <div>
      <h1>Hava Durumu</h1>
      <div class="sub">{{ forecast?.city || sehir }} · Open-Meteo verisi</div>
    </div>
    <div v-if="sehirler.length > 1" class="field" style="min-width:200px">
      <label for="sehir">Şehir</label>
      <select id="sehir" v-model="sehir" class="inp" @change="yukle">
        <option v-for="s in sehirler" :key="s" :value="s">{{ s }}</option>
      </select>
    </div>
  </div>

  <div v-if="loading" class="sub">Yükleniyor…</div>

  <div v-else-if="hata" class="err" role="alert">{{ hata }}</div>

  <div v-else-if="servisHatasi" class="info" role="status">
    Hava servisine ulaşılamadı, normal sulama takvimi gösteriliyor.
    <button class="btn2" style="margin-left:8px;min-height:36px" @click="yukle">Tekrar dene</button>
  </div>

  <template v-else-if="forecast">
    <div class="card" style="display:flex;gap:24px;flex-wrap:wrap;align-items:center;justify-content:space-between">
      <div>
        <div style="font-size:56px;font-weight:700">{{ forecast.current.temperature_c }}°C</div>
        <div class="sub">Şu an · {{ forecast.city }}</div>
      </div>
      <div style="display:flex;gap:10px;flex-wrap:wrap">
        <span class="badge b" style="padding:10px 14px">Nem %{{ forecast.current.humidity }}</span>
        <span class="badge b" style="padding:10px 14px">Yağış {{ forecast.current.rain_mm }} mm</span>
      </div>
    </div>

    <div>
      <h2>3 günlük tahmin</h2>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:20px">
        <div v-for="(d, i) in forecast.daily" :key="d.date" class="card">
          <div class="badge" :class="d.rain_mm >= 1 ? 'b' : 'g'">{{ etiket(d, i) }}</div>
          <div style="font-size:28px;font-weight:700;margin:10px 0 4px">{{ d.temp_min_c }}–{{ d.temp_max_c }}°C</div>
          <div class="sub">Yağış {{ d.rain_mm }} mm</div>
          <div class="sub">Ortalama nem %{{ d.humidity_mean }}</div>
        </div>
      </div>
    </div>

    <div class="card">
      <h2>Bitkilerin için uyarılar</h2>
      <div v-for="w in forecast.warnings" :key="w.type + w.date" class="row">
        <div>
          <span class="badge" :class="uyariRozet[w.type]?.[0] || 'b'">{{ uyariRozet[w.type]?.[1] || 'Uyarı' }}</span>
          <div style="margin-top:6px;font-size:14px"><b>{{ tarihEtiketi(w.date) }}:</b> {{ uyariMesaji(w.message) }}</div>
        </div>
      </div>
      <div v-if="!forecast.warnings.length" class="sub">Şu an uyarı yok, bitkilerin için hava uygun görünüyor.</div>
      <div class="note" style="margin-top:10px">Uyarılar basit eşiklere dayanır, kesin değildir.</div>
    </div>
  </template>
</template>
