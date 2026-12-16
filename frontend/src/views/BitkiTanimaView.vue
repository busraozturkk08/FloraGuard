<script setup>
import { ref, computed, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import { identificationApi, dosyaUrl } from '@/api/client'

// Fotoğraftan tür tanıma (N-01, N-02, N-04): Gateway -> Tanıma Servisi (Plant.id sarmalayıcı)
const router = useRouter()

const MAX_MB = 5
const foto = ref(null) // { dosya, onizleme, base64 }
const hata = ref('')
const running = ref(false)
const sonuc = ref(null) // Gateway'in kaydettiği satır + servisin ham cevabı

const ham = computed(() => sonuc.value?.llm_raw_result?.data ?? sonuc.value?.llm_raw_result ?? {})
const tanindi = computed(() => sonuc.value?.status === 'identified' && sonuc.value?.species_id)
const eminDegil = computed(() => !!ham.value.low_confidence)
const yuzde = (p) => (p == null ? null : Math.round(Number(p) * 100))

function fotoSec(e) {
  hata.value = ''
  sonuc.value = null
  const dosya = e.target.files?.[0]
  e.target.value = ''
  if (!dosya) return
  // Asıl kontrol Gateway'de (ilk baytlar); burada kullanıcıyı boşuna bekletmemek için erken uyarı
  if (!['image/jpeg', 'image/png'].includes(dosya.type)) {
    hata.value = 'Yalnızca JPEG ve PNG fotoğraflar kabul edilir.'
    return
  }
  if (dosya.size > MAX_MB * 1024 * 1024) {
    hata.value = `Fotoğraf en fazla ${MAX_MB} MB olabilir (seçilen: ${(dosya.size / 1024 / 1024).toFixed(1)} MB).`
    return
  }
  temizleOnizleme()
  const okuyucu = new FileReader()
  okuyucu.onload = () => (foto.value = { dosya, onizleme: URL.createObjectURL(dosya), base64: okuyucu.result })
  okuyucu.onerror = () => (hata.value = 'Fotoğraf okunamadı.')
  okuyucu.readAsDataURL(dosya)
}

function temizleOnizleme() {
  if (foto.value?.onizleme) URL.revokeObjectURL(foto.value.onizleme)
}
function kaldir() {
  temizleOnizleme()
  foto.value = null
  sonuc.value = null
  hata.value = ''
}
onBeforeUnmount(temizleOnizleme)

async function tani() {
  hata.value = ''
  sonuc.value = null
  running.value = true
  try {
    sonuc.value = await identificationApi.identify(foto.value.base64)
  } catch (e) {
    hata.value = e.response?.status === 503
      ? 'Tanıma servisine şu an ulaşılamıyor. Türü Bitki Ekle ekranında listeden seçebilirsin.'
      : e.userMessage
  } finally {
    running.value = false
  }
}

function bitkilerimeEkle() {
  router.push({ name: 'bitki-ekle', query: { tur: sonuc.value.species_id } })
}
</script>

<template>
  <div class="top">
    <div><h1>Bitki Tanıma</h1><div class="sub">Fotoğrafını yükle, bitkinin türünü bulalım.</div></div>
  </div>

  <div class="grid2">
    <div class="card" style="display:flex;flex-direction:column;gap:16px">
      <label class="field" style="cursor:pointer">
        <span style="font-weight:600;font-size:13px">Bitkinin fotoğrafı</span>
        <input type="file" accept="image/jpeg,image/png" class="inp" style="padding-top:10px" @change="fotoSec" />
        <span class="note">JPEG veya PNG, en fazla {{ MAX_MB }} MB. Bitkinin tamamı ve yaprakları net görünsün.</span>
      </label>

      <div v-if="foto" style="display:flex;gap:12px;align-items:center">
        <img :src="foto.onizleme" alt="Seçilen fotoğraf" style="width:120px;height:120px;object-fit:cover;border-radius:12px" />
        <div class="note">{{ foto.dosya.name }} · {{ Math.round(foto.dosya.size / 1024) }} KB
          <div><button class="btn2" style="min-height:32px;margin-top:6px" @click="kaldir">Kaldır</button></div>
        </div>
      </div>

      <div v-if="hata" class="err" role="alert">{{ hata }}</div>
      <button class="btn" :disabled="!foto || running" @click="tani">
        {{ running ? 'Fotoğraf inceleniyor…' : 'Türü Bul' }}
      </button>
      <div class="info">Yalnızca sistemimizdeki türler tanınır; listede olmayan bir bitki "tanınamadı" olarak döner.</div>
    </div>

    <div class="col2">
      <div v-if="!sonuc" class="card"><div class="sub">Sonuç burada görünecek.</div></div>

      <div v-else class="card">
        <div style="display:flex;gap:14px;align-items:flex-start">
          <img :src="dosyaUrl(sonuc.image_path)" alt="Tanınan fotoğraf" style="width:88px;height:88px;object-fit:cover;border-radius:10px" />
          <div style="flex:1">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:12px">
              <h2 style="margin:0">{{ tanindi ? (ham.species_name || 'Tür bulundu') : 'Tanınamadı' }}</h2>
              <span v-if="yuzde(sonuc.confidence) != null" class="badge" :class="eminDegil ? 'r' : 'o'">%{{ yuzde(sonuc.confidence) }}</span>
            </div>
            <div v-if="tanindi && ham.scientific_name" class="note" style="font-style:italic;margin-top:4px">{{ ham.scientific_name }}</div>
            <span v-if="ham.source === 'mock'" class="badge b" style="margin-top:6px;display:inline-block" title="PLANT_ID_API_KEY tanımlı değil; Tanıma Servisi sabit örnek sonuç döndürüyor">Sahte mod · örnek sonuç</span>
          </div>
        </div>

        <!-- N-04: düşük olasılık / N-02: listede yok -->
        <div v-if="eminDegil || !tanindi" class="card" style="background:#FEF0DC;border-color:#F3D9AE;color:#8A4B08;margin-top:12px" role="status">
          <b v-if="tanindi">Sistem emin değil.</b> {{ ham.message || 'Fotoğraftan güvenilir bir sonuç çıkmadı.' }}
        </div>
        <div v-else-if="ham.message" class="info" style="margin-top:12px" role="status">{{ ham.message }}</div>

        <template v-if="ham.candidates?.length">
          <div style="font-weight:600;font-size:14px;margin:14px 0 6px">Fotoğraf servisinin önerileri</div>
          <div v-for="c in ham.candidates" :key="c.name" class="row">
            <span style="font-style:italic">{{ c.name }}</span>
            <span class="note">%{{ yuzde(c.probability) }}</span>
          </div>
        </template>

        <div style="display:flex;gap:10px;margin-top:14px;flex-wrap:wrap">
          <button v-if="tanindi" class="btn" @click="bitkilerimeEkle">Bu türü bitkilerime ekle</button>
          <RouterLink :to="{ name: 'bitki-ekle' }" class="btn2">{{ tanindi ? 'Başka tür seç' : 'Türü listeden seç' }}</RouterLink>
        </div>
        <div class="note" style="margin-top:10px">Bu sonuç tahmindir, kesin karar değildir.</div>
      </div>
    </div>
  </div>
</template>
