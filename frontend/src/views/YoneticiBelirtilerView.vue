<script setup>
import { ref, computed, onMounted } from 'vue'
import { symptomApi, adminApi, hataMesaji } from '@/api/client'

const liste = ref([])
const loading = ref(true)
const error = ref('')
const ad = ref('')
const bolge = ref('leaf')
const hata = ref('')
const mesaj = ref('')
const bolgeAdi = { leaf: 'Yaprak', stem: 'Gövde', root: 'Kök', whole_plant: 'Bitkinin geneli' }
const gruplar = computed(() => {
  const m = {}
  liste.value.forEach((s) => (m[s.body_part] ||= []).push(s))
  return Object.entries(m).map(([k, items]) => ({ ad: bolgeAdi[k] || k, items }))
})

async function yukle() {
  loading.value = true
  error.value = ''
  try {
    liste.value = await symptomApi.list()
  } catch (e) {
    error.value = e.userMessage
  } finally {
    loading.value = false
  }
}
async function ekle() {
  hata.value = mesaj.value = ''
  if (!ad.value.trim()) return (hata.value = 'Belirti adı boş bırakılamaz.')
  try {
    await adminApi.addSymptom({ name: ad.value.trim(), body_part: bolge.value })
    ad.value = ''
    mesaj.value = 'Belirti eklendi.'
    await yukle()
  } catch (e) {
    hata.value = hataMesaji(e, 'Belirti ekleme')
  }
}
async function sil(s) {
  hata.value = mesaj.value = ''
  try {
    await adminApi.removeSymptom(s.id)
    await yukle()
  } catch (e) {
    hata.value = hataMesaji(e, 'Belirti silme')
  }
}
onMounted(yukle)
</script>

<template>
  <div class="top"><div><h1>Belirtiler</h1><div class="sub">{{ liste.length }} belirti kayıtlı.</div></div></div>
  <div v-if="loading" class="sub">Yükleniyor…</div>
  <div v-else-if="error" class="err" role="alert">{{ error }} <button class="btn2" style="margin-left:8px;min-height:36px" @click="yukle">Tekrar dene</button></div>
  <div v-else class="grid2">
    <div class="card">
      <h2>Belirti listesi</h2>
      <template v-for="g in gruplar" :key="g.ad">
        <div class="note" style="margin-top:8px;font-weight:600">{{ g.ad }}</div>
        <div v-for="s in g.items" :key="s.id" class="row"><span>{{ s.name }}</span><button class="btn2" style="min-height:36px;color:#9B1C14;border-color:#9B1C14" @click="sil(s)">Sil</button></div>
      </template>
    </div>
    <form class="card" style="display:flex;flex-direction:column;gap:14px" @submit.prevent="ekle">
      <h2 style="margin:0">Yeni belirti</h2>
      <div class="field"><label for="ad">Belirti adı</label><input id="ad" v-model="ad" class="inp" type="text" placeholder="Örn. Yaprak kıvrılması" /></div>
      <div class="field"><label for="bolge">Bölge</label>
        <select id="bolge" v-model="bolge" class="inp"><option v-for="(v, k) in bolgeAdi" :key="k" :value="k">{{ v }}</option></select></div>
      <div v-if="hata" class="err" role="alert">{{ hata }}</div>
      <div v-if="mesaj" class="info" role="status">{{ mesaj }}</div>
      <div><button class="btn">Ekle</button></div>
    </form>
  </div>
</template>
