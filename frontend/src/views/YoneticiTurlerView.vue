<script setup>
import { ref, computed, onMounted } from 'vue'
import { speciesApi, adminApi, hataMesaji } from '@/api/client'
import { isikMetni, toprakMetni, ortamMetni } from '@/utils/format'

const turler = ref([])
const q = ref('')
const sadeceBekleyen = ref(false) // Y-01: yalnızca kontrol bekleyen (Perenual'dan gelen) türler
const loading = ref(true)
const error = ref('')
const duzenlenen = ref(null) // null = yeni tür
const hata = ref('')
const mesaj = ref('')
const kontrolBusy = ref(false)
const bos = () => ({ common_name: '', scientific_name: '', watering_interval_days: '', light_need: 'medium', min_temp_c: '', care_notes: '', soil_type: '', habitat: 'indoor' })
const form = ref(bos())

async function yukle() {
  loading.value = true
  error.value = ''
  try {
    turler.value = await speciesApi.list()
  } catch (e) {
    error.value = e.userMessage
  } finally {
    loading.value = false
  }
}
const bekleyenSayisi = computed(() => turler.value.filter((t) => t.needs_review).length)
const gorunen = computed(() => {
  const s = q.value.trim().toLocaleLowerCase('tr-TR')
  return turler.value.filter(
    (t) =>
      (!sadeceBekleyen.value || t.needs_review) &&
      (!s || `${t.common_name} ${t.scientific_name}`.toLocaleLowerCase('tr-TR').includes(s)),
  )
})
// Seçili türün güncel hâli (liste yenilenince kontrol durumu buradan okunur)
const secili = computed(() => turler.value.find((t) => t.id === duzenlenen.value) || null)

function sec(t) {
  duzenlenen.value = t.id
  form.value = {
    common_name: t.common_name, scientific_name: t.scientific_name || '', watering_interval_days: t.watering_interval_days,
    light_need: t.light_need, min_temp_c: t.min_temp_c ?? '', care_notes: t.care_notes || '',
    soil_type: t.soil_type || '', habitat: t.habitat || 'indoor',
  }
  hata.value = mesaj.value = ''
}
function yeni() {
  duzenlenen.value = null
  form.value = bos()
  hata.value = mesaj.value = ''
}
async function kaydet() {
  hata.value = mesaj.value = ''
  const f = form.value
  if (!f.common_name.trim()) return (hata.value = 'Tür adı boş bırakılamaz.')
  const gun = Number(f.watering_interval_days)
  if (!Number.isInteger(gun) || gun <= 0) return (hata.value = "Sulama günü 0'dan büyük bir tam sayı olmalı.")
  const govde = {
    common_name: f.common_name.trim(), scientific_name: f.scientific_name.trim() || null,
    watering_interval_days: gun, light_need: f.light_need,
    min_temp_c: f.min_temp_c === '' ? null : Number(f.min_temp_c), care_notes: f.care_notes.trim() || null,
  }
  if (f.soil_type) govde.soil_type = f.soil_type // boşsa hiç gönderilmez (backend doğrulaması)
  if (f.habitat) govde.habitat = f.habitat
  try {
    await adminApi.saveSpecies(duzenlenen.value, govde)
    mesaj.value = 'Tür kaydedildi.'
    await yukle()
  } catch (e) {
    hata.value = hataMesaji(e, 'Tür kaydetme')
  }
}

// PATCH /species/:id/review -> needs_review = false (kayıt değerlerini değiştirmez; önce "Kaydet" ile düzeltme yapılır)
async function kontrolEdildi() {
  if (!duzenlenen.value) return
  hata.value = mesaj.value = ''
  kontrolBusy.value = true
  try {
    await adminApi.reviewSpecies(duzenlenen.value)
    mesaj.value = 'Tür kontrol edildi olarak işaretlendi.'
    await yukle()
  } catch (e) {
    hata.value = hataMesaji(e, 'Kontrol edildi işaretleme')
  } finally {
    kontrolBusy.value = false
  }
}
onMounted(yukle)
</script>

<template>
  <div class="top">
    <div>
      <h1>Bitki Türleri</h1>
      <div class="sub">
        {{ turler.length }} tür kayıtlı<template v-if="bekleyenSayisi">, {{ bekleyenSayisi }} tanesi kontrol bekliyor</template>.
      </div>
    </div>
    <button class="btn" @click="yeni">+ Tür Ekle</button>
  </div>
  <div v-if="loading" class="sub">Yükleniyor…</div>
  <div v-else-if="error" class="err" role="alert">{{ error }} <button class="btn2" style="margin-left:8px;min-height:36px" @click="yukle">Tekrar dene</button></div>
  <div v-else class="grid2">
    <div class="card">
      <input v-model="q" class="inp" type="text" aria-label="Tür ara" placeholder="Tür ara" style="margin-bottom:8px" />
      <div class="chips" style="margin-bottom:8px">
        <button class="tab" style="min-height:40px" :class="{ on: !sadeceBekleyen }" @click="sadeceBekleyen = false">Tümü</button>
        <button class="tab" style="min-height:40px" :class="{ on: sadeceBekleyen }" :aria-pressed="sadeceBekleyen" @click="sadeceBekleyen = true">
          Kontrol bekleyenler ({{ bekleyenSayisi }})
        </button>
      </div>
      <div style="max-height:560px;overflow:auto">
        <div v-for="t in gorunen" :key="t.id" class="row" style="cursor:pointer" @click="sec(t)">
          <div><b>{{ t.common_name }}</b><div class="note">{{ t.scientific_name }}</div></div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end">
            <span v-if="t.needs_review" class="badge o">Kontrol bekliyor</span>
            <span class="badge" :class="duzenlenen === t.id ? 'g' : 'b'">{{ t.watering_interval_days }} gün</span>
          </div>
        </div>
        <div v-if="!gorunen.length" class="sub">
          {{ sadeceBekleyen && !q.trim() ? 'Kontrol bekleyen tür yok.' : 'Aramana uyan tür yok.' }}
        </div>
      </div>
    </div>
    <form class="card" style="display:flex;flex-direction:column;gap:14px" @submit.prevent="kaydet">
      <h2 style="margin:0">{{ duzenlenen ? 'Tür düzenle' : 'Yeni tür' }}</h2>

      <div v-if="secili && secili.needs_review" class="card" style="background:#FEF0DC;border-color:#F3D9AE;color:#8A4B08" role="status">
        <b>Bu tür kontrol bekliyor.</b>
        <div style="font-size:14px;margin:4px 0 10px">Perenual'dan otomatik alındı; sulama aralığı ve ışık değerleri yaklaşık olabilir. Gerekirse değerleri düzeltip <b>Kaydet</b>'e bas, sonra işaretle.</div>
        <button type="button" class="btn" :disabled="kontrolBusy" @click="kontrolEdildi">{{ kontrolBusy ? 'İşaretleniyor…' : 'Kontrol edildi' }}</button>
      </div>
      <div v-else-if="secili" class="note">Bu tür kontrol edilmiş ya da elle eklenmiş.</div>

      <div class="field"><label for="ad">Ad</label><input id="ad" v-model="form.common_name" class="inp" type="text" /></div>
      <div class="field"><label for="bil">Bilimsel ad</label><input id="bil" v-model="form.scientific_name" class="inp" type="text" /></div>
      <div class="field"><label for="gun">Sulama günü</label><input id="gun" v-model="form.watering_interval_days" class="inp" type="number" min="1" /></div>
      <div class="field"><label for="isik">Işık</label>
        <select id="isik" v-model="form.light_need" class="inp"><option v-for="(v, k) in isikMetni" :key="k" :value="k">{{ v }}</option></select></div>
      <div class="field"><label for="toprak">Toprak türü</label>
        <select id="toprak" v-model="form.soil_type" class="inp"><option value="">Belirtilmedi</option><option v-for="(v, k) in toprakMetni" :key="k" :value="k">{{ v }}</option></select></div>
      <div class="field"><label for="ortam">Ortam</label>
        <select id="ortam" v-model="form.habitat" class="inp"><option v-for="(v, k) in ortamMetni" :key="k" :value="k">{{ v }}</option></select></div>
      <div class="field"><label for="sic">En düşük sıcaklık (°C)</label><input id="sic" v-model="form.min_temp_c" class="inp" type="number" /></div>
      <div class="field"><label for="not">Bakım notu</label><textarea id="not" v-model="form.care_notes" class="inp" style="min-height:84px;padding:10px 14px"></textarea></div>
      <div v-if="hata" class="err" role="alert">{{ hata }}</div>
      <div v-if="mesaj" class="info" role="status">{{ mesaj }}</div>
      <div style="display:flex;gap:10px"><button class="btn">Kaydet</button><button type="button" class="btn2" @click="yeni">Temizle</button></div>
    </form>
  </div>
</template>
