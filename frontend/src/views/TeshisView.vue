<script setup>
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { plantsApi, symptomApi, diagnosisApi, photoApi } from '@/api/client'
import { kisaTarih, teshisKaynak } from '@/utils/format'
import { fotoDogrula, dosyaOku, ragVeri, yuzde } from '@/utils/foto'

const route = useRoute()
const auth = useAuthStore()

const mod = ref('belirti') // belirti | foto
const plants = ref([])
const bitkiId = ref('')
const symptoms = ref([])
const secili = ref([])
const loading = ref(true)
const error = ref('')
const kayitMesaj = ref('')
const kayitHata = ref('')
const gecmis = ref([])

// ---- Belirtiyle teşhis ----
const running = ref(false)
const hata = ref('')
const sonuc = ref(null)
const cozumler = ref({}) // disease_id -> adımlar

// ---- Fotoğrafla teşhis ----
const fotoDosya = ref(null)
const onizleme = ref('')
const fotoHata = ref('')
const fotoServis = ref(false)
const fotoCalisiyor = ref(false)
const fotoSonuc = ref(null)
const fotoCozum = ref(null)

const bolgeAdi = { leaf: 'Yaprak', stem: 'Gövde', root: 'Kök', whole_plant: 'Bitkinin geneli' }
const gruplar = computed(() => {
  const m = {}
  symptoms.value.forEach((s) => (m[s.body_part] ||= []).push(s))
  return Object.entries(m).map(([part, items]) => ({ part, ad: bolgeAdi[part] || part, items }))
})
const adaylar = computed(() => (sonuc.value?.candidates || []).slice(0, 3))
const fotoDusuk = computed(() => !!fotoSonuc.value && (fotoSonuc.value.low_confidence || (fotoSonuc.value.confidence ?? 1) < 0.3))

function toggle(id) {
  secili.value = secili.value.includes(id) ? secili.value.filter((x) => x !== id) : [...secili.value, id]
}
function modDegistir(m) {
  mod.value = m
  kayitMesaj.value = kayitHata.value = ''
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
onBeforeUnmount(() => onizleme.value && URL.revokeObjectURL(onizleme.value))

// ---- Belirtiyle ----
async function teshisEt() {
  hata.value = kayitMesaj.value = kayitHata.value = ''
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
        await symptomApi.save({ user_plant_id: bitkiId.value, disease_id: en.disease_id, confidence: en.score, symptom_ids: secili.value })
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

// ---- Fotoğrafla ----
function fotoSec(e) {
  const f = e.target.files?.[0]
  fotoHata.value = ''
  fotoServis.value = false
  fotoSonuc.value = null
  if (!f) return
  const h = fotoDogrula(f)
  if (h) {
    fotoHata.value = h
    fotoDosya.value = null
    onizleme.value = ''
    e.target.value = ''
    return
  }
  if (onizleme.value) URL.revokeObjectURL(onizleme.value)
  fotoDosya.value = f
  onizleme.value = URL.createObjectURL(f)
}

async function fotoTeshisEt() {
  fotoHata.value = kayitMesaj.value = kayitHata.value = ''
  fotoServis.value = false
  fotoSonuc.value = null
  fotoCozum.value = null
  if (!bitkiId.value) return (fotoHata.value = 'Fotoğrafla teşhis için bir bitki seçmelisin.')
  if (!fotoDosya.value) return (fotoHata.value = 'Lütfen önce bir fotoğraf seç.')
  fotoCalisiyor.value = true
  try {
    // Gateway sonucu (D-06) teşhis geçmişine kendisi kaydeder
    const satir = await photoApi.diagnose(bitkiId.value, await dosyaOku(fotoDosya.value))
    const v = ragVeri(satir)
    fotoSonuc.value = {
      ...v,
      status: satir.status ?? v.status,
      confidence: satir.confidence ?? v.confidence,
      disease_id: satir.disease_id ?? v.disease_id,
    }
    if (fotoSonuc.value.disease_id) {
      try {
        // Çözüm dış API'den değil, kendi hastalık tablomuzdan gelir (D-04)
        fotoCozum.value = (await symptomApi.solution(fotoSonuc.value.disease_id)).steps
      } catch {
        fotoCozum.value = null
      }
    }
    kayitMesaj.value = 'Sonuç bitkinin teşhis geçmişine kaydedildi.'
    await loadGecmis()
  } catch (e) {
    if (!e.response || e.response.status >= 500) fotoServis.value = true
    fotoHata.value = e.userMessage || 'Fotoğraf teşhis edilemedi.'
  } finally {
    fotoCalisiyor.value = false
  }
}
</script>

<template>
  <div class="top">
    <div><h1>Teşhis</h1><div class="sub">Fotoğraf yükle ya da belirtileri seç, olası hastalığı ve çözümünü gör.</div></div>
  </div>

  <div v-if="loading" class="sub">Yükleniyor…</div>
  <div v-else-if="error" class="err" role="alert">
    {{ error }} <button class="btn2" style="margin-left:8px;min-height:36px" @click="yukle">Tekrar dene</button>
  </div>

  <div v-else class="grid2">
    <div class="card" style="display:flex;flex-direction:column;gap:16px">
      <div class="field">
        <label for="bitki">Bitki{{ mod === 'foto' ? '' : ' (isteğe bağlı)' }}</label>
        <select id="bitki" v-model="bitkiId" class="inp">
          <option value="">{{ mod === 'foto' ? 'Bitki seç' : 'Bitki seçmeden teşhis et' }}</option>
          <option v-for="p in plants" :key="p.user_plant_id" :value="p.user_plant_id">{{ p.nickname }} · {{ p.species_name }}</option>
        </select>
        <div class="note">Bitki seçersen sonuç geçmişine kaydedilir{{ mod === 'foto' ? '' : ' ve türüne yatkın hastalıklar öne çıkar' }}.</div>
      </div>

      <div class="chips">
        <button class="tab" :class="{ on: mod === 'foto' }" @click="modDegistir('foto')">Fotoğrafla</button>
        <button class="tab" :class="{ on: mod === 'belirti' }" @click="modDegistir('belirti')">Belirtiyle</button>
      </div>

      <!-- BELİRTİYLE -->
      <template v-if="mod === 'belirti'">
        <div v-for="g in gruplar" :key="g.part">
          <div style="font-weight:600;font-size:13px;margin-bottom:8px">{{ g.ad }}</div>
          <div class="chips">
            <button v-for="s in g.items" :key="s.id" class="tab" :class="{ on: secili.includes(s.id) }" style="min-height:40px" :aria-pressed="secili.includes(s.id)" @click="toggle(s.id)">
              {{ s.name }}
            </button>
          </div>
        </div>
        <div v-if="hata" class="err" role="alert">{{ hata }}</div>
        <button class="btn" :disabled="!secili.length || running" @click="teshisEt">
          {{ running ? 'Teşhis ediliyor…' : `Teşhis Et${secili.length ? ` (${secili.length} belirti)` : ''}` }}
        </button>
        <div v-if="!secili.length" class="note">Başlamak için en az bir belirti seç.</div>
      </template>

      <!-- FOTOĞRAFLA -->
      <template v-else>
        <div style="border:2px dashed #DCE5D8;border-radius:12px;padding:20px;text-align:center;display:flex;flex-direction:column;gap:12px;align-items:center">
          <img v-if="onizleme" :src="onizleme" alt="Seçilen yaprak fotoğrafı" style="max-width:100%;max-height:240px;border-radius:12px" />
          <div v-else class="sub">Henüz fotoğraf seçilmedi.</div>
          <label for="foto" class="btn2" style="cursor:pointer">{{ fotoDosya ? 'Başka fotoğraf seç' : 'Fotoğraf seç' }}</label>
          <input id="foto" type="file" accept="image/jpeg,image/png" style="position:absolute;opacity:0;width:1px;height:1px" @change="fotoSec" />
          <div class="note">JPG veya PNG, en fazla 5 MB. Hastalıklı yaprağı yakından, net çek.</div>
        </div>
        <div v-if="fotoHata" class="err" role="alert">{{ fotoHata }}</div>
        <div v-if="fotoServis" class="info" role="status">
          Fotoğraf servisi şu an çalışmıyor.
          <button class="btn2" style="margin-left:8px;min-height:36px" @click="modDegistir('belirti')">Belirtiyle teşhise geç</button>
        </div>
        <button class="btn" :disabled="!fotoDosya || fotoCalisiyor" @click="fotoTeshisEt">{{ fotoCalisiyor ? 'Teşhis ediliyor…' : 'Fotoğrafı Teşhis Et' }}</button>
      </template>
    </div>

    <div class="col2">
      <!-- Belirti sonuçları -->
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
      </template>

      <!-- Fotoğraf sonucu -->
      <template v-else-if="fotoSonuc">
        <div v-if="fotoSonuc.source === 'mock'" class="info" role="status">Bu sonuç örnek (demo) veridir, gerçek bir teşhis değildir.</div>
        <div v-if="fotoDusuk" class="card" style="background:#FEF0DC;border-color:#F3D9AE;color:#8A4B08" role="status">
          <b>Sistem emin değil.</b> {{ fotoSonuc.message || 'Sonuç düşük olasılıklı, belirtiyle teşhisi de dene.' }}
        </div>

        <div class="card">
          <template v-if="fotoSonuc.status === 'diagnosed'">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:12px">
              <h2 style="margin:0">{{ fotoSonuc.disease_name || 'Hastalık #' + fotoSonuc.disease_id }}</h2>
              <span class="badge" :class="fotoDusuk ? 'r' : 'o'">{{ yuzde(fotoSonuc.confidence) }}</span>
            </div>
            <div class="bar"><i :style="{ width: Math.round((fotoSonuc.confidence || 0) * 100) + '%' }"></i></div>
            <template v-if="fotoCozum?.length">
              <div style="font-weight:600;font-size:14px;margin:12px 0 6px">Çözüm adımları</div>
              <ol style="margin:0;padding-left:20px;font-size:14px;line-height:1.7"><li v-for="(a, k) in fotoCozum" :key="k">{{ a }}</li></ol>
            </template>
            <div class="note" style="margin-top:10px">Bu sonuç tahmindir, kesin karar değildir.</div>
          </template>
          <template v-else-if="fotoSonuc.status === 'healthy'">
            <h2>Bitki sağlıklı görünüyor</h2>
            <div class="sub">{{ fotoSonuc.message }}</div>
            <div class="note" style="margin-top:10px">Bu sonuç tahmindir, kesin karar değildir.</div>
          </template>
          <template v-else>
            <h2>Hastalık tanınamadı</h2>
            <div class="sub">{{ fotoSonuc.message || 'Fotoğraftaki sorun sistemimizdeki hastalıklarla eşleşmedi.' }}</div>
            <div style="margin-top:12px"><button class="btn2" @click="modDegistir('belirti')">Belirtiyle teşhis dene</button></div>
          </template>
        </div>

        <div v-if="fotoSonuc.candidates?.length" class="card">
          <h2>Diğer olası sonuçlar</h2>
          <div v-for="c in fotoSonuc.candidates" :key="c.name" style="margin-bottom:12px">
            <div style="display:flex;justify-content:space-between;font-size:14px"><span>{{ c.name }}</span><b>{{ yuzde(c.probability) }}</b></div>
            <div class="bar"><i :style="{ width: Math.round((c.probability || 0) * 100) + '%' }"></i></div>
          </div>
        </div>
      </template>

      <div v-if="kayitMesaj" class="info" role="status">{{ kayitMesaj }}</div>
      <div v-if="kayitHata" class="err" role="alert">{{ kayitHata }}</div>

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
