<script setup>
import { ref, onMounted } from 'vue'
import { adminApi, hataMesaji } from '@/api/client'

const liste = ref([])
const loading = ref(true)
const error = ref('')
const duzenlenen = ref(null)
const hata = ref('')
const mesaj = ref('')
const silOnay = ref(false)
const siliniyor = ref(false)
const bos = () => ({ name: '', symptoms: '', treatment: '', risk_min_humidity: '', risk_max_humidity: '', risk_min_temp_c: '', risk_max_temp_c: '' })
const form = ref(bos())

async function yukle() {
  loading.value = true
  error.value = ''
  try {
    liste.value = await adminApi.diseases()
  } catch (e) {
    error.value = e.userMessage
  } finally {
    loading.value = false
  }
}
function sec(d) {
  silOnay.value = false
  duzenlenen.value = d.id
  form.value = {
    name: d.name, symptoms: d.symptoms || '', treatment: d.treatment || '',
    risk_min_humidity: d.risk_min_humidity ?? '', risk_max_humidity: d.risk_max_humidity ?? '',
    risk_min_temp_c: d.risk_min_temp_c ?? '', risk_max_temp_c: d.risk_max_temp_c ?? '',
  }
  hata.value = mesaj.value = ''
}
function yeni() {
  silOnay.value = false
  duzenlenen.value = null
  form.value = bos()
  hata.value = mesaj.value = ''
}
const sayi = (v) => (v === '' || v === null ? null : Number(v))
async function kaydet() {
  hata.value = mesaj.value = ''
  const f = form.value
  if (!f.name.trim() || !f.symptoms.trim() || !f.treatment.trim()) return (hata.value = 'Ad, belirtiler ve çözüm boş bırakılamaz.')
  for (const k of ['risk_min_humidity', 'risk_max_humidity']) {
    const n = sayi(f[k])
    if (n !== null && (n < 0 || n > 100)) return (hata.value = 'Nem değerleri 0 ile 100 arasında olmalı.')
  }
  const tmin = sayi(f.risk_min_temp_c), tmax = sayi(f.risk_max_temp_c)
  if (tmin !== null && tmax !== null && tmax < tmin) return (hata.value = 'En yüksek sıcaklık, en düşükten küçük olamaz.')
  try {
    await adminApi.saveDisease(duzenlenen.value, {
      name: f.name.trim(), symptoms: f.symptoms.trim(), treatment: f.treatment.trim(),
      risk_min_humidity: sayi(f.risk_min_humidity), risk_max_humidity: sayi(f.risk_max_humidity),
      risk_min_temp_c: tmin, risk_max_temp_c: tmax,
    })
    mesaj.value = 'Hastalık kaydedildi.'
    await yukle()
  } catch (e) {
    hata.value = hataMesaji(e, 'Hastalık kaydetme')
  }
}
// Y-02: teşhis kayıtları kalır (hastalık bağı boşalır); eşleşmeler ve risk uyarıları silinir
async function sil() {
  hata.value = mesaj.value = ''
  siliniyor.value = true
  try {
    const silinen = await adminApi.removeDisease(duzenlenen.value)
    yeni()
    mesaj.value = `${silinen.name} silindi.`
    await yukle()
  } catch (e) {
    hata.value = hataMesaji(e, 'Hastalık silme')
  } finally {
    siliniyor.value = false
  }
}
onMounted(yukle)
</script>

<template>
  <div class="top">
    <div><h1>Hastalıklar</h1><div class="sub">{{ liste.length }} hastalık kayıtlı.</div></div>
    <button class="btn" @click="yeni">+ Hastalık Ekle</button>
  </div>
  <div v-if="loading" class="sub">Yükleniyor…</div>
  <div v-else-if="error" class="err" role="alert">{{ error }} <button class="btn2" style="margin-left:8px;min-height:36px" @click="yukle">Tekrar dene</button></div>
  <div v-else class="grid2">
    <div class="card">
      <h2>Hastalık listesi</h2>
      <div v-for="d in liste" :key="d.id" class="row" style="cursor:pointer" @click="sec(d)">
        <div><b>{{ d.name }}</b>
          <div v-if="d.risk_min_humidity != null" class="note">Risk: nem %{{ d.risk_min_humidity }}+, {{ d.risk_min_temp_c }}–{{ d.risk_max_temp_c }}°C</div></div>
        <span v-if="duzenlenen === d.id" class="badge g">Seçili</span>
      </div>
    </div>
    <form class="card" style="display:flex;flex-direction:column;gap:14px" @submit.prevent="kaydet">
      <h2 style="margin:0">{{ duzenlenen ? 'Hastalık düzenle' : 'Yeni hastalık' }}</h2>
      <div class="field"><label for="ad">Ad</label><input id="ad" v-model="form.name" class="inp" type="text" /></div>
      <div class="field"><label for="bel">Belirtiler (açıklama)</label><textarea id="bel" v-model="form.symptoms" class="inp" style="min-height:84px;padding:10px 14px"></textarea></div>
      <div class="field"><label for="coz">Çözüm</label><textarea id="coz" v-model="form.treatment" class="inp" style="min-height:84px;padding:10px 14px"></textarea></div>
      <div style="font-weight:600;font-size:13px">Tetikleyici hava koşulu</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
        <div class="field"><label for="n1">Nem en düşük (%)</label><input id="n1" v-model="form.risk_min_humidity" class="inp" type="number" /></div>
        <div class="field"><label for="n2">Nem en yüksek (%)</label><input id="n2" v-model="form.risk_max_humidity" class="inp" type="number" /></div>
        <div class="field"><label for="s1">Sıcaklık en düşük (°C)</label><input id="s1" v-model="form.risk_min_temp_c" class="inp" type="number" /></div>
        <div class="field"><label for="s2">Sıcaklık en yüksek (°C)</label><input id="s2" v-model="form.risk_max_temp_c" class="inp" type="number" /></div>
      </div>
      <div v-if="hata" class="err" role="alert">{{ hata }}</div>
      <div v-if="mesaj" class="info" role="status">{{ mesaj }}</div>
      <div style="display:flex;gap:10px"><button class="btn">Kaydet</button><button type="button" class="btn2" @click="yeni">Temizle</button>
        <button v-if="duzenlenen && !silOnay" type="button" class="btn2" style="margin-left:auto;color:#9B1C14;border-color:#9B1C14" @click="silOnay = true">Sil</button></div>
      <div v-if="silOnay" class="err" role="alert">
        <b>Bu hastalık silinsin mi?</b>
        <div style="margin:4px 0 10px">Tür ve belirti eşleşmeleri ile risk uyarıları da silinir. Geçmiş teşhis kayıtları kalır ama hastalık bağı boşalır. Geri alınamaz.</div>
        <div style="display:flex;gap:10px;flex-wrap:wrap">
          <button type="button" class="btn2" style="color:#9B1C14;border-color:#9B1C14" :disabled="siliniyor" @click="sil">{{ siliniyor ? 'Siliniyor…' : 'Evet, sil' }}</button>
          <button type="button" class="btn2" @click="silOnay = false">Vazgeç</button>
        </div>
      </div>
    </form>
  </div>
</template>
