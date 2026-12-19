<script setup>
import { ref, computed, onMounted } from 'vue'
import { speciesApi, adminApi, symptomApi, hataMesaji } from '@/api/client'

const turler = ref([])
const hastaliklar = ref([])
const eslesmeler = ref([]) // { species_id, disease_id }
const turId = ref('')
const belirtiler = ref([])
const belirtiEslesmeleri = ref([]) // { disease_id, symptom_id }
const hastalikId = ref('')
const belirtiYuklemeHatasi = ref('')
const belirtiBusyId = ref(null)
const belirtiHata = ref('')
const belirtiMesaj = ref('')
const loading = ref(true)
const error = ref('')
const busyId = ref(null)
const hata = ref('')
const mesaj = ref('')

async function yukle() {
  loading.value = true
  error.value = ''
  try {
    const [t, h, e] = await Promise.all([speciesApi.list(), adminApi.diseases(), adminApi.speciesDiseases()])
    turler.value = t
    hastaliklar.value = h
    eslesmeler.value = e
    if (!turId.value && t.length) turId.value = t[0].id
    if (!hastalikId.value && h.length) hastalikId.value = h[0].id
  } catch (e) {
    error.value = e.userMessage
  } finally {
    loading.value = false
  }
}

// Ayrı yüklenir: belirti listesi SOAP servisinden gelir, servis kapalıyken soldaki kart çalışmaya devam eder
async function belirtileriYukle() {
  belirtiYuklemeHatasi.value = ''
  try {
    const [b, e] = await Promise.all([symptomApi.list(), adminApi.diseaseSymptoms()])
    belirtiler.value = b
    belirtiEslesmeleri.value = e
  } catch (e) {
    belirtiYuklemeHatasi.value = e.userMessage
  }
}
const bagliBelirtiler = computed(
  () => new Set(belirtiEslesmeleri.value.filter((x) => x.disease_id === hastalikId.value).map((x) => x.symptom_id)),
)

async function belirtiDegistir(b) {
  belirtiHata.value = belirtiMesaj.value = ''
  belirtiBusyId.value = b.id
  try {
    if (bagliBelirtiler.value.has(b.id)) await adminApi.unlinkDiseaseSymptom(hastalikId.value, b.id)
    else await adminApi.linkDiseaseSymptom(hastalikId.value, b.id)
    belirtiMesaj.value = 'Eşleşme güncellendi.'
    belirtiEslesmeleri.value = await adminApi.diseaseSymptoms()
  } catch (e) {
    belirtiHata.value = hataMesaji(e, 'Eşleşme güncelleme')
  } finally {
    belirtiBusyId.value = null
  }
}

const bagli = computed(() => new Set(eslesmeler.value.filter((x) => Number(x.species_id) === Number(turId.value)).map((x) => Number(x.disease_id))))

async function degistir(h) {
  hata.value = mesaj.value = ''
  busyId.value = h.id
  try {
    if (bagli.value.has(h.id)) await adminApi.unlinkSpeciesDisease(turId.value, h.id)
    else await adminApi.linkSpeciesDisease(turId.value, h.id)
    mesaj.value = 'Eşleşme güncellendi.'
    eslesmeler.value = await adminApi.speciesDiseases()
  } catch (e) {
    hata.value = hataMesaji(e, 'Eşleşme güncelleme')
  } finally {
    busyId.value = null
  }
}
onMounted(() => {
  yukle()
  belirtileriYukle()
})
</script>

<template>
  <div class="top"><div><h1>Eşleşmeler</h1><div class="sub">Hastalık, belirti ve tür ilişkilerini düzenle.</div></div></div>
  <div v-if="loading" class="sub">Yükleniyor…</div>
  <div v-else-if="error" class="err" role="alert">{{ error }} <button class="btn2" style="margin-left:8px;min-height:36px" @click="yukle">Tekrar dene</button></div>
  <div v-else class="grid2">
    <div class="card" style="display:flex;flex-direction:column;gap:12px">
      <h2 style="margin:0">Tür – Hastalık</h2>
      <div class="field"><label for="tur">Bitki türü</label>
        <select id="tur" v-model="turId" class="inp"><option v-for="t in turler" :key="t.id" :value="t.id">{{ t.common_name }}</option></select></div>
      <label v-for="h in hastaliklar" :key="h.id" style="display:flex;align-items:center;gap:10px;min-height:44px;font-size:14px">
        <input type="checkbox" :checked="bagli.has(h.id)" :disabled="busyId === h.id" style="width:20px;height:20px;accent-color:#2E7D32" @change="degistir(h)" />
        {{ h.name }}
      </label>
      <div v-if="hata" class="err" role="alert">{{ hata }}</div>
      <div v-if="mesaj" class="info" role="status">{{ mesaj }}</div>
      <div class="note">Bir kutuya tıklayınca eşleşme hemen kaydedilir.</div>
    </div>
    <div class="card" style="display:flex;flex-direction:column;gap:12px">
      <h2 style="margin:0">Hastalık – Belirti</h2>
      <div v-if="belirtiYuklemeHatasi" class="err" role="alert">{{ belirtiYuklemeHatasi }} <button class="btn2" style="margin-left:8px;min-height:36px" @click="belirtileriYukle">Tekrar dene</button></div>
      <template v-else>
        <div class="field"><label for="hastalik">Hastalık</label>
          <select id="hastalik" v-model="hastalikId" class="inp"><option v-for="h in hastaliklar" :key="h.id" :value="h.id">{{ h.name }}</option></select></div>
        <label v-for="b in belirtiler" :key="b.id" style="display:flex;align-items:center;gap:10px;min-height:44px;font-size:14px">
          <input type="checkbox" :checked="bagliBelirtiler.has(b.id)" :disabled="belirtiBusyId === b.id" style="width:20px;height:20px;accent-color:#2E7D32" @change="belirtiDegistir(b)" />
          {{ b.name }}
        </label>
        <div v-if="belirtiHata" class="err" role="alert">{{ belirtiHata }}</div>
        <div v-if="belirtiMesaj" class="info" role="status">{{ belirtiMesaj }}</div>
        <div class="note">Belirtiyle teşhis bu eşleşmeleri kullanır. Hiçbir hastalığa bağlı olmayan belirti sonucu etkilemez.</div>
      </template>
    </div>
  </div>
</template>
