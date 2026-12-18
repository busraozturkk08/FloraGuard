<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { plantsApi, speciesApi, speciesDiseasesApi, riskApi, diagnosisApi, wateringApi } from '@/api/client'
import { sulamaMetni, isikMetni, kisaTarih, teshisKaynak, toprakMetni, ortamMetni } from '@/utils/format'
import AppIcon from '@/components/AppIcon.vue'
import SulamaFormu from '@/components/SulamaFormu.vue'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const id = computed(() => route.params.id)

const plant = ref(null)
const tur = ref(null)
const logs = ref([])
const gecmis = ref([])
const hastaliklar = ref([])
const riskGunleri = ref(null)
const riskHatasi = ref(false)
const loading = ref(true)
const error = ref('')
const actionError = ref('')
const busy = ref(false)
const sulamaFormu = ref(false)
const silOnay = ref(false)

async function loadPlant() {
  plant.value = await plantsApi.get(id.value)
  // GEÇİCİ: backend bitki sahipliğini bu uçta kontrol etmiyor (B-08)
  if (plant.value.owner_name !== auth.user.full_name) {
    plant.value = null
    throw Object.assign(new Error(), { userMessage: 'Bu bitkiye erişim yetkin yok.' })
  }
}
async function loadTur() {
  try {
    const list = await speciesApi.list()
    tur.value = list.find((s) => s.common_name === plant.value.species_name) || null
    if (tur.value) hastaliklar.value = await speciesDiseasesApi.bySpecies(tur.value.id)
  } catch {
    /* tür bilgisi alınamazsa sayfanın kalanı çalışmaya devam eder */
  }
}
async function loadLogs() {
  try {
    // GEÇİCİ: backend tüm sulamaları döndürüyor, bu bitkiye göre süzülüyor
    const all = await wateringApi.list()
    logs.value = all.filter((l) => l.user_plant_id === plant.value.user_plant_id)
  } catch {
    logs.value = []
  }
}
async function loadGecmis() {
  try {
    gecmis.value = await diagnosisApi.history(id.value)
  } catch {
    gecmis.value = []
  }
}
async function loadRisk() {
  riskHatasi.value = false
  try {
    riskGunleri.value = (await riskApi.plantForecast(id.value)).days
  } catch {
    riskGunleri.value = null
    riskHatasi.value = true
  }
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    await loadPlant()
  } catch (e) {
    error.value = e.userMessage || 'Bitki yüklenemedi.'
    loading.value = false
    return
  }
  loading.value = false
  await Promise.all([loadTur(), loadLogs(), loadGecmis(), loadRisk()])
}

const riskli = (h) =>
  !!riskGunleri.value?.some((d) => d.risks?.some((r) => Number(r.disease_id) === Number(h.disease_id) && r.is_risky))

async function sulandi(veri) {
  busy.value = true
  actionError.value = ''
  try {
    await wateringApi.create({ user_plant_id: plant.value.user_plant_id, ...veri })
    sulamaFormu.value = false
    await plantsApi.get(id.value).then((p) => (plant.value = p))
    await loadLogs()
  } catch (e) {
    actionError.value = e.userMessage
  } finally {
    busy.value = false
  }
}

async function sil() {
  busy.value = true
  actionError.value = ''
  try {
    await plantsApi.remove(id.value)
    router.push({ name: 'bitkilerim' })
  } catch (e) {
    const hazirDegil = [404, 405].includes(e.response?.status) && !e.response?.data?.message
    actionError.value = hazirDegil ? 'Silme özelliği için backend ucu henüz hazır değil.' : e.userMessage
    silOnay.value = false
  } finally {
    busy.value = false
  }
}

onMounted(load)
</script>

<template>
  <div><RouterLink to="/bitkilerim" class="lnk" style="font-size:14px;text-decoration:none">← Bitkilerim</RouterLink></div>

  <div v-if="loading" class="sub">Yükleniyor…</div>
  <div v-else-if="error" class="err" role="alert">{{ error }}</div>

  <template v-else-if="plant">
    <div class="top">
      <div>
        <h1>{{ plant.nickname }}</h1>
        <div class="sub">
          {{ plant.species_name }} · <span class="badge g">{{ plant.location_name }}</span>
        </div>
      </div>
      <div style="display:flex;gap:10px;flex-wrap:wrap">
        <button class="btn" :disabled="busy" @click="sulamaFormu = !sulamaFormu">Sulandı</button>
        <RouterLink :to="{ path: '/teshis', query: { bitki: plant.user_plant_id } }" class="btn2">Teşhis Et</RouterLink>
        <RouterLink :to="`/bitkilerim/${plant.user_plant_id}/duzenle`" class="btn2">Düzenle</RouterLink>
        <button class="btn2" style="color:#9B1C14;border-color:#9B1C14" :disabled="busy" @click="silOnay = true">Sil</button>
      </div>
    </div>

    <div v-if="actionError" class="err" role="alert">{{ actionError }}</div>
    <SulamaFormu v-if="sulamaFormu" :busy="busy" @kaydet="sulandi" @vazgec="sulamaFormu = false" />

    <div v-if="silOnay" class="card" style="border-color:#B3261E">
      <div style="font-weight:600;margin-bottom:6px">Bu bitki silinsin mi?</div>
      <div class="sub" style="margin:0 0 12px">Bakım ve teşhis kayıtları da silinecek.</div>
      <div style="display:flex;gap:10px">
        <button class="btn2" @click="silOnay = false">Vazgeç</button>
        <button class="btn" style="background:#B3261E" :disabled="busy" @click="sil">Evet, sil</button>
      </div>
    </div>

    <div class="grid2">
      <div class="col2">
        <div class="card" style="padding:0;overflow:hidden">
          <div class="plant-img" style="height:200px"><AppIcon name="leaf" :size="56" /></div>
          <div style="padding:16px">
            <div class="row"><span>Sonraki sulama</span><span class="badge" :class="sulamaMetni(plant.next_watering_date).cls">{{ sulamaMetni(plant.next_watering_date).text }}</span></div>
            <div class="row"><span>Sulama sıklığı</span><b>{{ plant.watering_interval_days }} günde bir</b></div>
            <div class="row"><span>Son sulama</span><b>{{ plant.last_watered_at ? kisaTarih(plant.last_watered_at) : 'Henüz sulanmadı' }}</b></div>
          </div>
        </div>

        <div class="card">
          <h2>Tür bilgisi</h2>
          <template v-if="tur">
            <div class="row"><span>Işık</span><b>{{ isikMetni[tur.light_need] || tur.light_need }}</b></div>
            <div v-if="tur.soil_type" class="row"><span>Toprak</span><b>{{ toprakMetni[tur.soil_type] || tur.soil_type }}</b></div>
            <div v-if="tur.habitat" class="row"><span>Ortam</span><b>{{ ortamMetni[tur.habitat] || tur.habitat }}</b></div>
            <div v-if="tur.min_temp_c != null" class="row"><span>En düşük sıcaklık</span><b>{{ tur.min_temp_c }}°C</b></div>
            <div class="row"><span>Konum</span><b>{{ plant.location_name }} · {{ plant.city }}</b></div>
            <div v-if="tur.care_notes" class="sub" style="margin-top:10px">{{ tur.care_notes }}</div>
          </template>
          <div v-else class="sub">Tür bilgisi şu an alınamadı.</div>
        </div>

        <div class="card">
          <h2>Yatkın olduğu hastalıklar</h2>
          <div v-for="h in hastaliklar" :key="h.disease_id" class="row">
            <div>
              <b>{{ h.disease_name }}</b>
              <div v-if="h.risk_min_humidity != null" class="note">
                Risk koşulu: nem %{{ h.risk_min_humidity }}–{{ h.risk_max_humidity }}, {{ h.risk_min_temp_c }}–{{ h.risk_max_temp_c }}°C
              </div>
            </div>
            <span v-if="riskGunleri" class="badge" :class="riskli(h) ? 'o' : 'g'">{{ riskli(h) ? 'Bu hafta risk var' : 'Risk yok' }}</span>
          </div>
          <div v-if="!hastaliklar.length" class="sub">Bu tür için kayıtlı hastalık yok.</div>
          <div v-if="riskHatasi" class="info" style="margin-top:10px">Hava riski şu an hesaplanamadı.</div>
          <div class="note" style="margin-top:10px">Risk uyarıları tahmindir, kesin değildir.</div>
        </div>
      </div>

      <div class="col2">
        <div class="card">
          <h2>Bakım geçmişi</h2>
          <div v-for="l in logs" :key="l.id" class="row">
            <div>Sulama<span v-if="l.note" class="note"> · {{ l.note }}</span></div>
            <span class="note">{{ kisaTarih(l.watered_at) }} · {{ l.amount_ml }} ml</span>
          </div>
          <div v-if="!logs.length" class="sub">Henüz bakım kaydı yok.</div>
        </div>

        <div class="card">
          <h2>Teşhis geçmişi</h2>
          <div v-for="g in gecmis" :key="g.diagnosis_id" class="row">
            <div>
              <b v-if="g.status === 'diagnosed'">{{ g.disease_name }}</b>
              <b v-else-if="g.status === 'healthy'">Sağlıklı</b>
              <b v-else>Tanınamadı</b>
              <div class="note">{{ teshisKaynak(g.source) }}<template v-if="g.confidence != null"> · %{{ Math.round(g.confidence * 100) }}</template></div>
            </div>
            <span class="note">{{ kisaTarih(g.created_at) }}</span>
          </div>
          <div v-if="!gecmis.length" class="sub">Henüz teşhis kaydı yok.</div>
        </div>
      </div>
    </div>
  </template>
</template>
