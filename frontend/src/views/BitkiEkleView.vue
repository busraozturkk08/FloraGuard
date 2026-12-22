<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { speciesApi, locationsApi, plantsApi } from '@/api/client'
import BitkiResmi from '@/components/BitkiResmi.vue'
import { isikMetni, toprakMetni, ortamMetni } from '@/utils/format'

const auth = useAuthStore()
const router = useRouter()
const route = useRoute()

const species = ref([])
const locations = ref([])
const speciesId = ref('')
const nickname = ref('')
const locationId = ref(null) // konum id'si ya da 'yeni'
const yeni = ref({ name: '', location_type: 'indoor', city: '' })
const loading = ref(true)
const saving = ref(false)
const error = ref('')

// ---- T-03: listede olmayan tür ----
const araAcik = ref(false)
const araMetni = ref('')
const araniyor = ref(false)
const araHata = ref('')
const araSonuc = ref(null) // { source, results }
const ekleniyor = ref(null)
const eklendi = ref('')
const disKaynak = computed(() => !!araSonuc.value && araSonuc.value.source !== 'database')

async function turAra(disarida = false) {
  araHata.value = eklendi.value = ''
  araSonuc.value = null
  if (araMetni.value.trim().length < 3) return (araHata.value = 'Arama için en az 3 harf yaz.')
  araniyor.value = true
  try {
    araSonuc.value = await speciesApi.search(araMetni.value.trim(), disarida)
  } catch (e) {
    araHata.value = e.userMessage
  } finally {
    araniyor.value = false
  }
}

async function turSec(s) {
  araHata.value = eklendi.value = ''
  if (!disKaynak.value) {
    speciesId.value = s.id
    araAcik.value = false
    return
  }
  ekleniyor.value = s.external_id
  try {
    const r = await speciesApi.import(s.external_id)
    const i = species.value.findIndex((x) => x.id === r.species.id)
    if (i < 0) species.value.push(r.species)
    else species.value[i] = r.species // resmi yeni tamamlanmış olabilir
    speciesId.value = r.species.id
    eklendi.value = r.created ? `${r.species.common_name} tür listesine eklendi.` : `${r.species.common_name} zaten listede, seçildi.`
    araAcik.value = false
  } catch (e) {
    araHata.value = e.userMessage
  } finally {
    ekleniyor.value = null
  }
}

const tur = computed(() => species.value.find((s) => String(s.id) === String(speciesId.value)))

onMounted(async () => {
  try {
    const [sp, loc] = await Promise.all([speciesApi.list(), locationsApi.list()])
    species.value = sp
    const q = Number(route.query.tur) // Bitki Tanıma sonucundan gelen tür
    if (sp.some((s) => s.id === q)) speciesId.value = q
    if (route.query.ara) {
      araAcik.value = true
      araMetni.value = String(route.query.ara) // Bitki Tanıma'da listemizde bulunamayan tür
      turAra()
    }
    locations.value = loc.filter((l) => l.user_id === auth.user.id)
    locationId.value = locations.value.length ? locations.value[0].id : 'yeni'
  } catch (e) {
    error.value = e.userMessage
  } finally {
    loading.value = false
  }
})

async function kaydet() {
  error.value = ''
  if (!speciesId.value) return (error.value = 'Lütfen bir bitki türü seç.')
  if (!nickname.value.trim()) return (error.value = 'Lütfen bitkiye bir takma ad ver.')
  if (locationId.value === 'yeni' && (!yeni.value.name.trim() || !yeni.value.city.trim()))
    return (error.value = 'Yeni konum için ad ve şehir gir.')

  saving.value = true
  try {
    if (locationId.value === 'yeni') {
      const loc = await locationsApi.create({
        user_id: auth.user.id,
        name: yeni.value.name.trim(),
        location_type: yeni.value.location_type,
        city: yeni.value.city.trim(),
      })
      locations.value.push(loc) // bitki eklenemezse tekrar konum oluşmasın
      locationId.value = loc.id
    }
    await plantsApi.create({
      location_id: locationId.value,
      species_id: Number(speciesId.value),
      nickname: nickname.value.trim(),
    })
    router.push({ name: 'bitkilerim' })
  } catch (e) {
    error.value = e.userMessage
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="top">
    <div><h1>Bitki Ekle</h1><div class="sub">Yeni bir bitki kaydet.</div></div>
  </div>

  <div v-if="loading" class="sub">Yükleniyor…</div>
  <div v-else class="grid2">
    <form class="card" style="display:flex;flex-direction:column;gap:16px" @submit.prevent="kaydet">
      <div v-if="error" class="err" role="alert">{{ error }}</div>

      <div class="field">
        <label for="tur">Bitki türü</label>
        <select id="tur" v-model="speciesId" class="inp">
          <option value="" disabled>Tür seç</option>
          <option v-for="s in species" :key="s.id" :value="s.id">
            {{ s.common_name }}{{ s.scientific_name ? ` (${s.scientific_name})` : '' }}
          </option>
        </select>
        <div v-if="eklendi" class="info" role="status">{{ eklendi }}</div>
        <button v-if="!araAcik" type="button" class="btn2" style="align-self:flex-start;min-height:36px" @click="araAcik = true">Türüm listede yok</button>
      </div>

      <div v-if="araAcik" style="display:flex;flex-direction:column;gap:12px;background:#F6F8F3;border-radius:12px;padding:14px">
        <div class="field">
          <label for="turara">Tür ara</label>
          <input id="turara" v-model="araMetni" class="inp" type="text" maxlength="100" placeholder="Acer palmatum" @keydown.enter.prevent="turAra()" />
          <div class="note">Latince ya da İngilizce adını yaz. Önce kendi listemize, yoksa Perenual'a bakılır.</div>
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap">
          <button type="button" class="btn" :disabled="araniyor" @click="turAra()">{{ araniyor ? 'Aranıyor…' : 'Ara' }}</button>
          <button type="button" class="btn2" @click="araAcik = false">Kapat</button>
        </div>
        <div v-if="araHata" class="err" role="alert">{{ araHata }}</div>
        <template v-if="araSonuc">
          <div v-if="araSonuc.source === 'mock'" class="info" role="status">Bu sonuçlar örnek (demo) veridir.</div>
          <div v-for="s in araSonuc.results" :key="s.external_id || s.id" class="row" style="padding:8px 0">
            <div><b>{{ s.common_name }}</b><div class="note">{{ s.scientific_name }}</div></div>
            <button type="button" class="btn2" style="min-height:36px" :disabled="ekleniyor !== null" @click="turSec(s)">
              {{ !disKaynak ? 'Seç' : ekleniyor === s.external_id ? 'Ekleniyor…' : 'Ekle ve seç' }}
            </button>
          </div>
          <div v-if="!araSonuc.results.length" class="sub">Bulunamadı. Perenual Türkçe ad bilmiyor; Latince adıyla dene, örneğin defne için Laurus nobilis. Adını bilmiyorsan <RouterLink to="/bitki-tanima">fotoğrafından tanı</RouterLink>.</div>
          <button v-if="!disKaynak" type="button" class="btn2" style="align-self:flex-start;min-height:36px" :disabled="araniyor" @click="turAra(true)">Aradığım bunlar değil, Perenual'da ara</button>
        </template>
      </div>

      <div class="field">
        <label for="takma">Takma ad</label>
        <input id="takma" v-model="nickname" class="inp" type="text" placeholder="Salon Monsterası" maxlength="100" />
      </div>

      <div>
        <div style="font-weight:600;font-size:13px;margin-bottom:8px">Konum</div>
        <div class="chips">
          <button v-for="l in locations" :key="l.id" type="button" class="tab" :class="{ on: locationId === l.id }" @click="locationId = l.id">
            {{ l.name }} · {{ l.city }}
          </button>
          <button type="button" class="tab" :class="{ on: locationId === 'yeni' }" @click="locationId = 'yeni'">+ Yeni konum</button>
        </div>
      </div>

      <div v-if="locationId === 'yeni'" style="display:flex;flex-direction:column;gap:12px;background:#F6F8F3;border-radius:12px;padding:14px">
        <div class="field"><label for="kad">Konum adı</label><input id="kad" v-model="yeni.name" class="inp" type="text" placeholder="Balkon" /></div>
        <div class="field">
          <label for="ktip">Konum tipi</label>
          <select id="ktip" v-model="yeni.location_type" class="inp">
            <option value="indoor">İç mekan</option>
            <option value="outdoor">Dış mekan</option>
          </select>
        </div>
        <div class="field">
          <label for="kcity">Şehir (hava durumu için)</label>
          <input id="kcity" v-model="yeni.city" class="inp" type="text" placeholder="İstanbul" list="sehirler" />
          <datalist id="sehirler"><option>İstanbul</option><option>Ankara</option><option>İzmir</option><option>Bursa</option><option>Antalya</option></datalist>
        </div>
      </div>

      <div class="note">Sulama sıklığı seçtiğin türden otomatik gelir.</div>
      <div style="display:flex;gap:10px;flex-wrap:wrap">
        <button class="btn" :disabled="saving">{{ saving ? 'Kaydediliyor…' : 'Kaydet' }}</button>
        <RouterLink to="/bitkilerim" class="btn2">İptal</RouterLink>
      </div>
    </form>

    <div class="card">
      <h2>Tür bilgisi</h2>
      <template v-if="tur">
        <BitkiResmi
          v-if="tur.image_path" :tur-resmi="tur.image_path" :kaynak="tur.image_credit" :kaynak-url="tur.image_source_url"
          :alt="tur.common_name" :yukseklik="200" style="margin:0 0 12px"
        />
        <div style="font-weight:600">{{ tur.common_name }}</div>
        <div class="sub" style="margin-bottom:8px">{{ tur.scientific_name }}</div>
        <div class="row"><span>Işık</span><b>{{ isikMetni[tur.light_need] || tur.light_need }}</b></div>
        <div class="row"><span>Sulama</span><b>{{ tur.watering_interval_days }} günde bir</b></div>
        <div v-if="tur.soil_type" class="row"><span>Toprak</span><b>{{ toprakMetni[tur.soil_type] || tur.soil_type }}</b></div>
        <div v-if="tur.habitat" class="row"><span>Ortam</span><b>{{ ortamMetni[tur.habitat] || tur.habitat }}</b></div>
        <div v-if="tur.min_temp_c != null" class="row"><span>En düşük sıcaklık</span><b>{{ tur.min_temp_c }}°C</b></div>
        <div v-if="tur.care_notes" class="sub" style="margin-top:10px">{{ tur.care_notes }}</div>
      </template>
      <div v-else class="sub">Bir tür seç, bilgileri burada görünsün.</div>
    </div>
  </div>
</template>
