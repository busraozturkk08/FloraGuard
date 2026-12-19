<script setup>
import { ref, onBeforeUnmount } from 'vue'
import { photoApi, speciesApi } from '@/api/client'
import { fotoDogrula, dosyaOku, ragVeri, yuzde } from '@/utils/foto'
import { isikMetni, toprakMetni } from '@/utils/format'

const dosya = ref(null)
const onizleme = ref('')
const hata = ref('')
const servisHatasi = ref(false)
const calisiyor = ref(false)
const sonuc = ref(null)
const tur = ref(null)

function sec(e) {
  const f = e.target.files?.[0]
  hata.value = ''
  servisHatasi.value = false
  sonuc.value = null
  if (!f) return
  const h = fotoDogrula(f)
  if (h) {
    hata.value = h
    dosya.value = null
    onizleme.value = ''
    e.target.value = ''
    return
  }
  if (onizleme.value) URL.revokeObjectURL(onizleme.value)
  dosya.value = f
  onizleme.value = URL.createObjectURL(f)
}

async function tani() {
  hata.value = ''
  servisHatasi.value = false
  sonuc.value = null
  tur.value = null
  if (!dosya.value) return (hata.value = 'Lütfen önce bir fotoğraf seç.')
  calisiyor.value = true
  try {
    const satir = await photoApi.identify(await dosyaOku(dosya.value))
    const v = ragVeri(satir)
    sonuc.value = {
      ...v,
      status: satir.status ?? v.status,
      confidence: satir.confidence ?? v.confidence,
      species_id: satir.species_id ?? v.species_id,
      candidates: v.candidates || [],
    }
    if (sonuc.value.species_id) {
      try {
        tur.value = (await speciesApi.list()).find((s) => s.id === Number(sonuc.value.species_id)) || null
      } catch {
        /* tür bilgisi alınamazsa sonuç yine gösterilir */
      }
    }
  } catch (e) {
    if (!e.response || e.response.status >= 500) servisHatasi.value = true
    hata.value = e.userMessage || 'Fotoğraf tanınamadı.'
  } finally {
    calisiyor.value = false
  }
}

onBeforeUnmount(() => onizleme.value && URL.revokeObjectURL(onizleme.value))
</script>

<template>
  <div class="top"><div><h1>Bitki Tanıma</h1><div class="sub">Fotoğraftan bitki türünü öğren.</div></div></div>

  <div class="grid2">
    <div class="card" style="display:flex;flex-direction:column;gap:16px">
      <div style="border:2px dashed #DCE5D8;border-radius:12px;padding:20px;text-align:center;display:flex;flex-direction:column;gap:12px;align-items:center">
        <img v-if="onizleme" :src="onizleme" alt="Seçilen bitki fotoğrafı" style="max-width:100%;max-height:280px;border-radius:12px" />
        <div v-else class="sub">Henüz fotoğraf seçilmedi.</div>
        <label for="foto" class="btn2" style="cursor:pointer">{{ dosya ? 'Başka fotoğraf seç' : 'Fotoğraf seç' }}</label>
        <input id="foto" type="file" accept="image/jpeg,image/png" style="position:absolute;opacity:0;width:1px;height:1px" @change="sec" />
        <div class="note">JPG veya PNG, en fazla 5 MB. Bitkinin tamamını net gösteren bir fotoğraf seç.</div>
      </div>
      <div v-if="hata" class="err" role="alert">{{ hata }}</div>
      <div v-if="servisHatasi" class="info" role="status">
        Tanıma servisine ulaşılamadı. Türü listeden seçerek devam edebilirsin.
        <RouterLink to="/bitkilerim/yeni" class="lnk">Bitki Ekle</RouterLink>
      </div>
      <button class="btn" :disabled="!dosya || calisiyor" @click="tani">{{ calisiyor ? 'Tanınıyor…' : 'Bitkiyi Tanı' }}</button>
    </div>

    <div v-if="sonuc" class="col2">
      <div v-if="sonuc.source === 'mock'" class="info" role="status">Bu sonuç örnek (demo) veridir, gerçek bir tanıma değildir.</div>
      <div v-if="sonuc.low_confidence" class="card" style="background:#FEF0DC;border-color:#F3D9AE;color:#8A4B08" role="status">
        <b>Sistem emin değil.</b> {{ sonuc.message }}
      </div>

      <div class="card">
        <template v-if="sonuc.status === 'identified'">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:12px">
            <h2 style="margin:0">{{ sonuc.species_name }}</h2>
            <span class="badge" :class="sonuc.low_confidence ? 'o' : 'g'">{{ yuzde(sonuc.confidence) }}</span>
          </div>
          <div class="sub">{{ sonuc.scientific_name }}</div>
          <div class="bar"><i :style="{ width: Math.round((sonuc.confidence || 0) * 100) + '%' }"></i></div>
          <template v-if="tur">
            <div class="row" style="margin-top:12px"><span>Işık</span><b>{{ isikMetni[tur.light_need] || tur.light_need }}</b></div>
            <div class="row"><span>Sulama</span><b>{{ tur.watering_interval_days }} günde bir</b></div>
            <div v-if="tur.soil_type" class="row"><span>Toprak</span><b>{{ toprakMetni[tur.soil_type] || tur.soil_type }}</b></div>
          </template>
          <div v-if="!sonuc.low_confidence" class="sub" style="margin-top:10px">{{ sonuc.message }}</div>
          <div style="margin-top:14px">
            <RouterLink :to="{ path: '/bitkilerim/yeni', query: { tur: sonuc.species_id } }" class="btn">Bu türü bitkilerime ekle</RouterLink>
          </div>
        </template>
        <template v-else>
          <h2>Tür tanınamadı</h2>
          <div class="sub">{{ sonuc.message || 'Bu fotoğraftan bir tür belirlenemedi.' }}</div>
          <div v-if="sonuc.candidates.length" style="margin-top:14px">
            <RouterLink :to="{ path: '/bitkilerim/yeni', query: { ara: sonuc.candidates[0].name } }" class="btn2">{{ sonuc.candidates[0].name }} türünü ara ve ekle</RouterLink>
          </div>
        </template>
      </div>

      <div v-if="sonuc.candidates.length" class="card">
        <h2>En olası türler</h2>
        <div v-for="c in sonuc.candidates" :key="c.name" style="margin-bottom:14px">
          <div style="display:flex;justify-content:space-between;font-size:14px"><span>{{ c.name }}</span><b>{{ yuzde(c.probability) }}</b></div>
          <div class="bar"><i :style="{ width: Math.round((c.probability || 0) * 100) + '%' }"></i></div>
        </div>
        <div class="note">Bu sonuçlar tahmindir, kesin karar değildir.</div>
      </div>
    </div>
  </div>
</template>
