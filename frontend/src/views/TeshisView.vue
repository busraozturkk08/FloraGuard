<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { plantsApi, symptomApi, diagnosisApi, dosyaUrl } from '@/api/client'
import { kisaTarih, teshisKaynak } from '@/utils/format'

const route = useRoute()
const auth = useAuthStore()

const plants = ref([])
const bitkiId = ref('')
const symptoms = ref([])
const secili = ref([])
const loading = ref(true)
const error = ref('')
const running = ref(false)
const hata = ref('')
const sonuc = ref(null)
const cozumler = ref({}) // disease_id -> adımlar
const kayitMesaj = ref('')
const kayitHata = ref('')
const gecmis = ref([])

// ---- Fotoğrafla teşhis (D-03, D-04, D-05) ----
const mod = ref('belirti') // 'foto' | 'belirti'
const MAX_MB = 5
const foto = ref(null) // { dosya, onizleme, base64 }
const fotoHata = ref('')
const fotoSonuc = ref(null) // { kayit, hastalik, adimlar, sahte }

function fotoSec(e) {
  fotoHata.value = ''
  fotoSonuc.value = null
  const dosya = e.target.files?.[0]
  e.target.value = '' // aynı dosya yeniden seçilebilsin
  if (!dosya) return
  // Asıl kontrol Gateway'de; burada kullanıcıyı boşuna bekletmemek için erken uyarı
  if (!['image/jpeg', 'image/png'].includes(dosya.type)) {
    fotoHata.value = 'Yalnızca JPEG ve PNG fotoğraflar kabul edilir.'
    return
  }
  if (dosya.size > MAX_MB * 1024 * 1024) {
    fotoHata.value = `Fotoğraf en fazla ${MAX_MB} MB olabilir (seçilen: ${(dosya.size / 1024 / 1024).toFixed(1)} MB).`
    return
  }
  if (foto.value?.onizleme) URL.revokeObjectURL(foto.value.onizleme)
  const okuyucu = new FileReader()
  okuyucu.onload = () => {
    foto.value = { dosya, onizleme: URL.createObjectURL(dosya), base64: okuyucu.result }
  }
  okuyucu.onerror = () => (fotoHata.value = 'Fotoğraf okunamadı.')
  okuyucu.readAsDataURL(dosya)
}

function fotoTemizle() {
  if (foto.value?.onizleme) URL.revokeObjectURL(foto.value.onizleme)
  foto.value = null
  fotoSonuc.value = null
  fotoHata.value = ''
}

async function fotoylaTeshis() {
  fotoHata.value = ''
  fotoSonuc.value = null
  running.value = true
  try {
    const kayit = await diagnosisApi.photo(bitkiId.value, foto.value.base64)
    const ham = kayit.llm_raw_result?.data ?? kayit.llm_raw_result ?? {}
    let cozum = null
    if (kayit.status === 'diagnosed' && kayit.disease_id) {
      try {
        cozum = await symptomApi.solution(kayit.disease_id) // D-02: çözüm adımları (SOAP)
      } catch {
        cozum = null
      }
    }
    fotoSonuc.value = {
      kayit,
      hastalik: cozum?.disease_name ?? null,
      aciklama: cozum?.description ?? null,
      adimlar: cozum?.steps ?? [],
      sahte: ham.source === 'mock',
    }
    await loadGecmis() // kayıt Gateway tarafından zaten yapıldı (D-06)
  } catch (e) {
    fotoHata.value = e.response?.status === 503
      ? 'Fotoğraf servisine şu an ulaşılamıyor. Belirtiyle teşhisi kullanabilirsin.'
      : e.userMessage
  } finally {
    running.value = false
  }
}

const bolgeAdi = { leaf: 'Yaprak', stem: 'Gövde', root: 'Kök', whole_plant: 'Bitkinin geneli' }
const gruplar = computed(() => {
  const m = {}
  symptoms.value.forEach((s) => (m[s.body_part] ||= []).push(s))
  return Object.entries(m).map(([part, items]) => ({ part, ad: bolgeAdi[part] || part, items }))
})
const adaylar = computed(() => (sonuc.value?.candidates || []).slice(0, 3))

function toggle(id) {
  secili.value = secili.value.includes(id) ? secili.value.filter((x) => x !== id) : [...secili.value, id]
}

async function loadGecmis() {
  gecmis.value = []
  if (!bitkiId.value) return
  try {
    gecmis.value = await diagnosisApi.history(bitkiId.value)
  } catch {
    gecmis.value = []
  }
}
watch(bitkiId, loadGecmis)

async function yukle() {
  loading.value = true
  error.value = ''
  try {
    const [all, sy] = await Promise.all([plantsApi.list(), symptomApi.list()])
    // GEÇİCİ: backend herkesin bitkisini döndürüyor (B-08), ad ile süzülüyor
    plants.value = all.filter((p) => p.owner_name === auth.user.full_name && p.is_active !== false)
    symptoms.value = sy
    const q = Number(route.query.bitki)
    if (plants.value.some((p) => p.user_plant_id === q)) bitkiId.value = q
  } catch (e) {
    error.value = e.userMessage
  } finally {
    loading.value = false
  }
}
onMounted(yukle)

async function teshisEt() {
  hata.value = ''
  kayitMesaj.value = ''
  kayitHata.value = ''
  sonuc.value = null
  cozumler.value = {}
  running.value = true
  try {
    const payload = { symptom_ids: secili.value }
    if (bitkiId.value) payload.user_plant_id = bitkiId.value
    sonuc.value = await symptomApi.diagnose(payload)

    // Çözüm adımları (D-02)
    await Promise.all(
      adaylar.value.map(async (c) => {
        try {
          cozumler.value[c.disease_id] = (await symptomApi.solution(c.disease_id)).steps
        } catch {
          cozumler.value[c.disease_id] = null
        }
      }),
    )

    // D-06: bitki seçiliyse en olası sonuç teşhis geçmişine kaydedilir
    const en = adaylar.value[0]
    if (bitkiId.value && en) {
      try {
        await symptomApi.save({
          user_plant_id: bitkiId.value,
          disease_id: en.disease_id,
          confidence: en.score,
          symptom_ids: secili.value,
        })
        kayitMesaj.value = 'Sonuç bitkinin teşhis geçmişine kaydedildi.'
        await loadGecmis()
      } catch (e) {
        kayitHata.value = `Sonuç geçmişe kaydedilemedi: ${e.userMessage}`
      }
    }
  } catch (e) {
    hata.value = e.userMessage
  } finally {
    running.value = false
  }
}
</script>

<template>
  <div class="top">
    <div><h1>Teşhis</h1><div class="sub">Belirtileri seç, olası hastalığı ve çözümünü gör.</div></div>
  </div>

  <div v-if="loading" class="sub">Yükleniyor…</div>
  <div v-else-if="error" class="err" role="alert">
    {{ error }} <button class="btn2" style="margin-left:8px;min-height:36px" @click="yukle">Tekrar dene</button>
  </div>

  <div v-else class="grid2">
    <div class="card" style="display:flex;flex-direction:column;gap:16px">
      <div class="field">
        <label for="bitki">Bitki (isteğe bağlı)</label>
        <select id="bitki" v-model="bitkiId" class="inp">
          <option value="">Bitki seçmeden teşhis et</option>
          <option v-for="p in plants" :key="p.user_plant_id" :value="p.user_plant_id">{{ p.nickname }} · {{ p.species_name }}</option>
        </select>
        <div class="note">Bitki seçersen sonuç geçmişine kaydedilir ve türüne yatkın hastalıklar öne çıkar.</div>
      </div>

      <div class="chips" role="tablist">
        <button class="tab" :class="{ on: mod === 'foto' }" role="tab" :aria-selected="mod === 'foto'" @click="mod = 'foto'">Fotoğrafla</button>
        <button class="tab" :class="{ on: mod === 'belirti' }" role="tab" :aria-selected="mod === 'belirti'" @click="mod = 'belirti'">Belirtiyle</button>
      </div>

      <!-- Fotoğrafla teşhis -->
      <template v-if="mod === 'foto'">
        <div v-if="!bitkiId" class="info">Fotoğrafla teşhis sonucu bitkinin geçmişine kaydedilir; önce yukarıdan bir bitki seç.</div>
        <label class="field" style="cursor:pointer">
          <span style="font-weight:600;font-size:13px">Hastalıklı bölgenin fotoğrafı</span>
          <input type="file" accept="image/jpeg,image/png" class="inp" style="padding-top:10px" @change="fotoSec" />
          <span class="note">JPEG veya PNG, en fazla {{ MAX_MB }} MB. Yaprağı yakından ve iyi ışıkta çek.</span>
        </label>
        <div v-if="foto" style="display:flex;gap:12px;align-items:center">
          <img :src="foto.onizleme" alt="Seçilen fotoğraf" style="width:96px;height:96px;object-fit:cover;border-radius:10px" />
          <div class="note">{{ foto.dosya.name }} · {{ Math.round(foto.dosya.size / 1024) }} KB
            <div><button class="btn2" style="min-height:32px;margin-top:6px" @click="fotoTemizle">Kaldır</button></div>
          </div>
        </div>
        <div v-if="fotoHata" class="err" role="alert">{{ fotoHata }}</div>
        <button class="btn" :disabled="!foto || !bitkiId || running" @click="fotoylaTeshis">
          {{ running ? 'Fotoğraf inceleniyor…' : 'Fotoğrafla Teşhis Et' }}
        </button>
      </template>

      <!-- Belirtiyle teşhis -->
      <template v-else>
      <div v-for="g in gruplar" :key="g.part">
        <div style="font-weight:600;font-size:13px;margin-bottom:8px">{{ g.ad }}</div>
        <div class="chips">
          <button v-for="s in g.items" :key="s.id" class="tab" :class="{ on: secili.includes(s.id) }" style="min-height:40px" :aria-pressed="secili.includes(s.id)" @click="toggle(s.id)">
            {{ s.name }}
          </button>
        </div>
      </div>

      <div class="info">Fotoğraf servisi çalışmazsa belirtiyle teşhis her zaman kullanılabilir.</div>
      <div v-if="hata" class="err" role="alert">{{ hata }}</div>
      <button class="btn" :disabled="!secili.length || running" @click="teshisEt">
        {{ running ? 'Teşhis ediliyor…' : `Teşhis Et${secili.length ? ` (${secili.length} belirti)` : ''}` }}
      </button>
      <div v-if="!secili.length" class="note">Başlamak için en az bir belirti seç.</div>
      </template>
    </div>

    <div class="col2">
      <!-- Fotoğrafla teşhis sonucu -->
      <div v-if="mod === 'foto' && fotoSonuc" class="card">
        <div style="display:flex;gap:14px;align-items:flex-start">
          <img :src="dosyaUrl(fotoSonuc.kayit.image_path)" alt="Teşhis edilen fotoğraf" style="width:88px;height:88px;object-fit:cover;border-radius:10px" />
          <div style="flex:1">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:12px">
              <h2 style="margin:0">
                <template v-if="fotoSonuc.kayit.status === 'diagnosed'">{{ fotoSonuc.hastalik || 'Hastalık bulundu' }}</template>
                <template v-else-if="fotoSonuc.kayit.status === 'healthy'">Sağlıklı görünüyor</template>
                <template v-else>Tanınamadı</template>
              </h2>
              <span v-if="fotoSonuc.kayit.confidence != null" class="badge o">%{{ Math.round(fotoSonuc.kayit.confidence * 100) }}</span>
            </div>
            <span v-if="fotoSonuc.sahte" class="badge b" style="margin-top:6px;display:inline-block" title="PLANT_ID_API_KEY tanımlı değil; Tanıma Servisi sabit örnek sonuç döndürüyor">Sahte mod · örnek sonuç</span>
          </div>
        </div>
        <div v-if="fotoSonuc.kayit.status === 'not_recognized'" class="sub" style="margin-top:12px">
          Fotoğraftan güvenilir bir sonuç çıkmadı. Daha net bir fotoğraf dene ya da
          <a href="#" @click.prevent="mod = 'belirti'">belirtiyle teşhis et</a>.
        </div>
        <div v-if="fotoSonuc.aciklama" style="font-size:14px;margin:12px 0 8px;color:#3E4C43">{{ fotoSonuc.aciklama }}</div>
        <template v-if="fotoSonuc.adimlar.length">
          <div style="font-weight:600;font-size:14px;margin-bottom:6px">Çözüm adımları</div>
          <ol style="margin:0;padding-left:20px;font-size:14px;line-height:1.7"><li v-for="(a, k) in fotoSonuc.adimlar" :key="k">{{ a }}</li></ol>
        </template>
        <div class="note" style="margin-top:10px">Bu sonuç tahmindir, kesin karar değildir. Sonuç bitkinin teşhis geçmişine kaydedildi.</div>
      </div>

      <template v-if="mod === 'belirti'">
      <div v-if="sonuc && sonuc.low_confidence" class="card" style="background:#FEF0DC;border-color:#F3D9AE;color:#8A4B08" role="status">
        <b>Sistem emin değil.</b> {{ sonuc.message }}
      </div>
      <div v-else-if="sonuc && adaylar.length" class="info" role="status">{{ sonuc.message }}</div>
      <div v-if="sonuc && !adaylar.length" class="card"><div class="sub">Seçtiğin belirtilere uyan bir hastalık bulunamadı.</div></div>

      <div v-for="(c, i) in adaylar" :key="c.disease_id" class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px">
          <h2 style="margin:0">{{ c.disease_name }}</h2>
          <span class="badge" :class="c.score < 0.3 ? 'r' : 'o'">%{{ Math.round(c.score * 100) }}</span>
        </div>
        <div class="bar"><i :style="{ width: Math.round(c.score * 100) + '%' }"></i></div>
        <div class="note" style="margin-top:6px">
          {{ c.matched_symptoms }}/{{ c.total_symptoms }} belirti eşleşti
          <span v-if="c.species_prone" class="badge g" style="margin-left:6px">Bu tür için yatkın</span>
        </div>
        <div v-if="c.description" style="font-size:14px;margin:12px 0 8px;color:#3E4C43">{{ c.description }}</div>
        <template v-if="cozumler[c.disease_id]?.length">
          <div style="font-weight:600;font-size:14px;margin-bottom:6px">Çözüm adımları</div>
          <ol style="margin:0;padding-left:20px;font-size:14px;line-height:1.7"><li v-for="(a, k) in cozumler[c.disease_id]" :key="k">{{ a }}</li></ol>
        </template>
        <div v-else-if="c.treatment" style="font-size:14px"><b>Çözüm:</b> {{ c.treatment }}</div>
        <div v-if="i === 0" class="note" style="margin-top:10px">Bu sonuç tahmindir, kesin karar değildir.</div>
      </div>

      <div v-if="kayitMesaj" class="info" role="status">{{ kayitMesaj }}</div>
      <div v-if="kayitHata" class="err" role="alert">{{ kayitHata }}</div>
      </template>

      <div v-if="bitkiId" class="card">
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
        <div v-if="!gecmis.length" class="sub">Bu bitki için henüz teşhis kaydı yok.</div>
      </div>
    </div>
  </div>
</template>
