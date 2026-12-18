<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { plantsApi, wateringApi, weatherApi } from '@/api/client'
import { sulamaMetni, gunFarki, kisaTarih } from '@/utils/format'
import SulamaFormu from '@/components/SulamaFormu.vue'

const auth = useAuthStore()
const plants = ref([])
const logs = ref([])
const yagis = ref({}) // şehir -> bugünkü yağış (mm)
const loading = ref(true)
const error = ref('')
const actionError = ref('')
const tab = ref('bugun') // bugun | hafta | geciken
const gun = ref(null) // haftalık şeritten seçilen gün (0..6)
const secilenId = ref(null)
const busyId = ref(null)
const formId = ref(null) // miktar ve not formu açık olan bitki
const yeniAralik = ref(null)
const aralikMesaj = ref('')
const aralikHata = ref('')

async function loadPlants() {
  const all = await plantsApi.list()
  // GEÇİCİ: backend herkesin bitkisini döndürüyor (B-08), ad ile süzülüyor
  plants.value = all.filter((p) => p.owner_name === auth.user.full_name && p.is_active !== false)
}
async function loadLogs() {
  try {
    logs.value = await wateringApi.list()
  } catch {
    logs.value = []
  }
}
async function loadYagis() {
  const cities = [...new Set(plants.value.filter((p) => p.location_type === 'outdoor').map((p) => p.city))]
  const res = await Promise.allSettled(cities.map((c) => weatherApi.forecast(c)))
  const m = {}
  res.forEach((r, i) => {
    if (r.status === 'fulfilled') m[cities[i]] = r.value.daily?.[0]?.rain_mm ?? 0
  })
  yagis.value = m // hava servisi çökerse yağış bilgisi boş kalır, takvim yine çalışır (H-05)
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    await loadPlants()
  } catch (e) {
    error.value = e.userMessage
    loading.value = false
    return
  }
  loading.value = false
  loadLogs()
  loadYagis()
}

const satirlar = computed(() => plants.value.map((p) => ({ ...p, fark: gunFarki(p.next_watering_date) })))
// Hiç sulanmamış bitki (fark = null) sulanması gerekenler arasında sayılır
const bugunMu = (p) => p.fark === null || p.fark <= 0
function eslesir(p) {
  if (gun.value !== null) return gun.value === 0 ? bugunMu(p) : p.fark === gun.value
  if (tab.value === 'bugun') return bugunMu(p)
  if (tab.value === 'hafta') return p.fark !== null && p.fark >= 0 && p.fark <= 6
  return p.fark === null || p.fark < 0
}
const liste = computed(() => satirlar.value.filter(eslesir).sort((a, b) => (a.fark ?? -999) - (b.fark ?? -999)))
const gecikenSayisi = computed(() => satirlar.value.filter((p) => p.fark === null || p.fark < 0).length)
const bugunSayisi = computed(() => satirlar.value.filter(bugunMu).length)
const hafta = computed(() =>
  Array.from({ length: 7 }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() + i)
    return {
      i,
      etiket: i === 0 ? 'Bugün' : d.toLocaleDateString('tr-TR', { weekday: 'short' }),
      gunNo: d.getDate(),
      sayi: satirlar.value.filter((p) => (i === 0 ? bugunMu(p) : p.fark === i)).length,
    }
  }),
)

const secilen = computed(
  () => satirlar.value.find((p) => p.user_plant_id === secilenId.value) || liste.value[0] || null,
)
const secilenLoglar = computed(() =>
  secilen.value ? logs.value.filter((l) => l.user_plant_id === secilen.value.user_plant_id).slice(0, 8) : [],
)
watch(
  () => secilen.value?.user_plant_id,
  () => {
    yeniAralik.value = secilen.value?.watering_interval_days ?? null
    aralikMesaj.value = ''
    aralikHata.value = ''
  },
  { immediate: true },
)

function sekme(t) {
  tab.value = t
  gun.value = null
}
const ertele = (p) =>
  p.location_type === 'outdoor' && (yagis.value[p.city] ?? 0) >= 1 && bugunMu(p) // H-02
const durum = (p) => (p.fark === null ? { text: 'Hiç sulanmadı', cls: 'o' } : sulamaMetni(p.next_watering_date))

async function yenile() {
  await loadPlants()
  await loadLogs()
}

async function sulandi(p, veri) {
  busyId.value = p.user_plant_id
  actionError.value = ''
  try {
    await wateringApi.create({ user_plant_id: p.user_plant_id, ...veri })
    formId.value = null
    await yenile() // sonraki tarih backend tarafından hesaplanır (S-04)
  } catch (e) {
    actionError.value = e.userMessage
  } finally {
    busyId.value = null
  }
}

async function kaydetAralik() {
  aralikHata.value = ''
  aralikMesaj.value = ''
  try {
    await plantsApi.updateInterval(secilen.value.user_plant_id, yeniAralik.value)
    aralikMesaj.value = 'Sulama sıklığı güncellendi.'
    await yenile()
  } catch (e) {
    const hazirDegil = [404, 405].includes(e.response?.status) && !e.response?.data?.message
    aralikHata.value = hazirDegil ? 'Sıklık güncelleme için backend ucu henüz hazır değil.' : e.userMessage
  }
}
const azalt = () => (yeniAralik.value = Math.max(1, yeniAralik.value - 1))
const artir = () => (yeniAralik.value = Math.min(365, yeniAralik.value + 1))

onMounted(load)
</script>

<template>
  <div class="top">
    <div>
      <h1>Sulama Takvimi</h1>
      <div class="sub">
        <template v-if="loading">Yükleniyor…</template>
        <template v-else>{{ bugunSayisi }} bitki bugün sulanmalı<template v-if="gecikenSayisi">, {{ gecikenSayisi }} tanesi gecikmiş ya da hiç sulanmamış</template>.</template>
      </div>
    </div>
    <div class="chips">
      <button class="tab" :class="{ on: tab === 'bugun' && gun === null }" @click="sekme('bugun')">Bugün</button>
      <button class="tab" :class="{ on: tab === 'hafta' && gun === null }" @click="sekme('hafta')">Bu hafta</button>
      <button class="tab" :class="{ on: tab === 'geciken' && gun === null }" @click="sekme('geciken')">
        Geciken <span v-if="gecikenSayisi" class="badge r">{{ gecikenSayisi }}</span>
      </button>
    </div>
  </div>

  <div v-if="error" class="err" role="alert">
    {{ error }} <button class="btn2" style="margin-left:8px;min-height:36px" @click="load">Tekrar dene</button>
  </div>
  <div v-if="actionError" class="err" role="alert">{{ actionError }}</div>

  <template v-if="!loading && !error">
    <div style="display:grid;grid-template-columns:repeat(7,minmax(80px,1fr));gap:10px;overflow-x:auto">
      <button
        v-for="d in hafta" :key="d.i"
        class="day" :class="{ on: gun === d.i || (gun === null && d.i === 0) }"
        style="cursor:pointer;font-family:inherit"
        @click="gun = d.i"
      >
        <div>{{ d.etiket }}</div>
        <div style="font-size:20px;font-weight:700;margin:4px 0">{{ d.gunNo }}</div>
        <div>{{ d.sayi }} bitki</div>
      </button>
    </div>

    <div class="grid2">
      <div class="card">
        <h2>Sulama listesi</h2>
        <template v-for="p in liste" :key="p.user_plant_id">
        <div class="row" :style="secilen?.user_plant_id === p.user_plant_id ? 'background:#F6F8F3;margin:0 -12px;padding-left:12px;padding-right:12px;border-radius:10px' : ''">
          <div style="cursor:pointer;flex:1" @click="secilenId = p.user_plant_id">
            <b>{{ p.nickname }}</b>
            <div class="sub">{{ p.location_name }} · Her {{ p.watering_interval_days }} günde bir</div>
            <span class="badge" :class="durum(p).cls">{{ durum(p).text }}</span>
            <span v-if="ertele(p)" class="badge b" style="margin-left:6px">Yağmur var, sulamayı ertele</span>
          </div>
          <button :class="ertele(p) ? 'btn2' : 'btn'" :disabled="busyId === p.user_plant_id" @click="formId = formId === p.user_plant_id ? null : p.user_plant_id">Sulandı</button>
        </div>
        <SulamaFormu v-if="formId === p.user_plant_id" :busy="busyId === p.user_plant_id" @kaydet="sulandi(p, $event)" @vazgec="formId = null" />
        </template>
        <div v-if="!liste.length" class="sub">Bu görünümde sulanacak bitki yok.</div>
        <div class="note" style="margin-top:8px">"Sulandı"ya basınca sonraki tarih otomatik hesaplanır.</div>
      </div>

      <div v-if="secilen" class="col2">
        <div class="card">
          <h2>Sulama sıklığı · {{ secilen.nickname }}</h2>
          <div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap">
            <button class="num" aria-label="Azalt" @click="azalt">−</button>
            <div style="font-size:22px;font-weight:700;min-width:90px;text-align:center">{{ yeniAralik }} gün</div>
            <button class="num" aria-label="Artır" @click="artir">+</button>
            <button class="btn" style="margin-left:auto" :disabled="yeniAralik === secilen.watering_interval_days" @click="kaydetAralik">Kaydet</button>
          </div>
          <div class="note" style="margin-top:10px">Tür önerisi ile başlar, istediğin gibi değiştirebilirsin.</div>
          <div v-if="aralikHata" class="err" style="margin-top:10px" role="alert">{{ aralikHata }}</div>
          <div v-if="aralikMesaj" class="info" style="margin-top:10px" role="status">{{ aralikMesaj }}</div>
        </div>

        <div class="card">
          <h2>Bakım geçmişi · {{ secilen.nickname }}</h2>
          <div v-for="l in secilenLoglar" :key="l.id" class="row">
            <div>Sulama<span v-if="l.note" class="note"> · {{ l.note }}</span></div>
            <span class="note">{{ kisaTarih(l.watered_at) }} · {{ l.amount_ml }} ml</span>
          </div>
          <div v-if="!secilenLoglar.length" class="sub">Henüz bakım kaydı yok.</div>
        </div>
      </div>
    </div>
  </template>
</template>
