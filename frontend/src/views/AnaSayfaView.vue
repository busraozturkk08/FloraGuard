<script setup>
import { ref, computed, onMounted } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { plantsApi, wateringApi, weatherApi, riskApi, reminderApi, dailyPlanApi } from '@/api/client'
import { gunAdi, tarihEtiketi, uyariMesaji, uyariRozet, gunFarki } from '@/utils/format'

const auth = useAuthStore()

// ---- Kullanıcı verisi ----
const plants = ref([])
const forecast = ref(null)
const plantsError = ref('')
const weatherError = ref('')
const loading = ref(false)
const busyId = ref(null)

// ---- Bugünün hatırlatmaları (M-02) ----
const hatirlatmalar = ref([])
const hatirDurum = ref('yukleniyor') // yukleniyor | tamam | hata
const hatirTur = { watering: 'Sulama', weather_watering: 'Hava' }

async function loadHatirlatma() {
  hatirDurum.value = 'yukleniyor'
  try {
    const [h, tum] = await Promise.all([reminderApi.list(), plantsApi.list().catch(() => [])])
    const ad = Object.fromEntries(tum.map((p) => [p.user_plant_id, p.nickname]))
    hatirlatmalar.value = h
      .map((x) => ({ ...x, fark: gunFarki(x.remind_date) }))
      // Bugünküler ve günü geçtiği hâlde hâlâ bekleyen sulamalar
      .filter((x) => !x.is_sent && (x.fark === 0 || (x.fark < 0 && x.reminder_type === 'watering')))
      .map((x) => ({ ...x, bitki: ad[x.user_plant_id] || 'Bitki' }))
    hatirDurum.value = 'tamam'
  } catch {
    hatirDurum.value = 'hata'
  }
}

// ---- Hava x hastalık risk uyarıları (R-03, R-04, R-05) ----
const riskler = ref([])
const riskDurum = ref('yukleniyor') // yukleniyor | tamam | hata
const riskNot = ref('')

async function loadRisk() {
  riskDurum.value = 'yukleniyor'
  try {
    const all = await plantsApi.list()
    const benim = all.filter((p) => p.is_active !== false)
    const sonuc = await Promise.allSettled(benim.map((p) => riskApi.plantForecast(p.user_plant_id)))
    const ok = sonuc.filter((r) => r.status === 'fulfilled').map((r) => r.value)
    if (benim.length && !ok.length) {
      riskDurum.value = 'hata'
      return
    }
    const liste = []
    ok.forEach((pl) => {
      const gorulen = new Set()
      pl.days.forEach((d) =>
        (d.risks || []).forEach((r) => {
          if (!r.is_risky || gorulen.has(r.disease_id)) return
          gorulen.add(r.disease_id) // aynı hastalık için ilk riskli günü göster
          liste.push({
            key: `${pl.user_plant_id}-${r.disease_id}`,
            bitki: pl.nickname,
            hastalik: r.disease_name,
            tarih: String(d.date).slice(0, 10),
            zaman: d.label === 'şu an' ? 'Şu an' : tarihEtiketi(String(d.date).slice(0, 10)),
            mesaj: r.message,
            ic: pl.location_type === 'indoor',
          })
        }),
      )
    })
    liste.sort((a, b) => a.tarih.localeCompare(b.tarih))
    riskler.value = liste
    riskNot.value = ok[0]?.disclaimer || ''
    riskDurum.value = 'tamam'
  } catch {
    riskDurum.value = 'hata'
  }
}

const city = computed(() => plants.value.find((p) => p.city)?.city || 'İstanbul')

async function load() {
  loading.value = true
  try {
    // Günlük plan: ertelenenler de listede kalır, yalnızca etiketlenir (H-02)
    const plan = await dailyPlanApi.get()
    plants.value = [...plan.wateringTasks, ...plan.postponedTasks].sort((a, b) =>
      String(a.next_watering).localeCompare(String(b.next_watering)),
    )
  } catch (e) {
    plantsError.value = e.userMessage
  }
  try {
    forecast.value = await weatherApi.forecast(city.value)
  } catch {
    // H-05: hava servisi çökerse normal takvimle devam
    weatherError.value = 'Hava servisine ulaşılamadı, normal sulama takvimi gösteriliyor.'
  }
  loading.value = false
  loadRisk()
  loadHatirlatma()
}

async function sulandi(p) {
  busyId.value = p.user_plant_id
  plantsError.value = ''
  try {
    // amount_ml backend'de zorunlu; şimdilik 250 ml varsayılan
    await wateringApi.create({ user_plant_id: p.user_plant_id, amount_ml: 250 })
    plants.value = plants.value.filter((x) => x.user_plant_id !== p.user_plant_id)
    loadHatirlatma() // sulanan bitkinin hatırlatması sonraki tarihe geçer
  } catch (e) {
    plantsError.value = e.userMessage
  } finally {
    busyId.value = null
  }
}

function gecikme(p) {
  const d = new Date(p.next_watering)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return Math.round((today - d) / 86400000)
}
// H-02: erteleme kararını Gateway verir (her bitkinin kendi şehrine göre)
const ertele = (p) => p.action === 'postponed_due_to_rain'

onMounted(() => {
  if (auth.role === 'user') load()
})
</script>

<template>
  <!-- MİSAFİR -->
  <template v-if="auth.role === 'guest'">
    <div class="card" style="padding:40px;display:flex;flex-direction:column;gap:16px;background:#E3F1E1;border-color:#CFE3CC">
      <h1 style="font-size:34px;max-width:640px">Bitkilerin için akıllı bakım ve erken uyarı</h1>
      <div style="font-size:16px;max-width:600px;color:#3E4C43">Sulama zamanlarını takip et, hava durumuna göre uyarı al, fotoğraftan bitki tanı ve hastalıkları erken yakala.</div>
      <div style="display:flex;gap:12px;flex-wrap:wrap">
        <RouterLink to="/kayit" class="btn">Ücretsiz Kayıt Ol</RouterLink>
        <RouterLink to="/giris" class="btn2">Giriş Yap</RouterLink>
      </div>
    </div>
    <div class="grid2">
      <div class="card"><h2>Sulama takibi</h2><div class="sub">Her bitki için sulama sıklığı, "Sulandı" butonu ve bakım geçmişi.</div></div>
      <div class="card"><h2>Hava × hastalık uyarısı</h2><div class="sub">Nem ve sıcaklığa göre mantar gibi riskleri önceden gör.</div></div>
      <div class="card"><h2>Fotoğrafla teşhis</h2><div class="sub">Yaprak fotoğrafı yükle, olası hastalığı ve çözümü öğren.</div></div>
    </div>
    <div class="note">Teşhis ve risk sonuçları tahmindir, kesin karar değildir.</div>
  </template>

  <!-- YÖNETİCİ -->
  <template v-else-if="auth.role === 'admin'">
    <div class="top">
      <div><h1>Merhaba, {{ auth.firstName }}</h1><div class="sub">Sistem verilerini yönet ve istatistikleri izle.</div></div>
    </div>
    <div class="grid2">
      <RouterLink to="/yonetici/turler" class="card"><h2>Bitki Türleri</h2><div class="sub">Tür ekle ve düzenle.</div></RouterLink>
      <RouterLink to="/yonetici/hastaliklar" class="card"><h2>Hastalıklar</h2><div class="sub">Hastalık, çözüm ve tetikleyici koşullar.</div></RouterLink>
      <RouterLink to="/yonetici/belirtiler" class="card"><h2>Belirtiler</h2><div class="sub">Belirti listesi.</div></RouterLink>
      <RouterLink to="/yonetici/eslesmeler" class="card"><h2>Eşleşmeler</h2><div class="sub">Hastalık–belirti ve tür–hastalık ilişkileri.</div></RouterLink>
      <RouterLink to="/yonetici/istatistikler" class="card"><h2>İstatistikler</h2><div class="sub">Kullanıcı, hastalık ve tür özetleri.</div></RouterLink>
    </div>
  </template>

  <!-- KULLANICI -->
  <template v-else>
    <div class="top">
      <div>
        <h1>Merhaba, {{ auth.firstName }}</h1>
        <div class="sub">
          <template v-if="loading">Yükleniyor…</template>
          <template v-else-if="plants.length">Bugün {{ plants.length }} bitkini sulaman gerekiyor.</template>
          <template v-else>Bugün sulanacak bitkin yok.</template>
        </div>
      </div>
    </div>

    <div v-if="weatherError" class="info" role="status">{{ weatherError }}</div>

    <div class="grid2">
      <div class="col2">
        <div class="card">
          <h2>Bugün sulanacaklar</h2>
          <div v-if="plantsError" class="err" role="alert" style="margin-bottom:8px">{{ plantsError }}</div>
          <div v-for="p in plants" :key="p.user_plant_id" class="row">
            <div>
              <b>{{ p.nickname }}</b>
              <div class="sub">{{ p.location_name }} · {{ p.species_name }}</div>
              <span v-if="gecikme(p) > 0" class="badge r">{{ gecikme(p) }} gün gecikti</span>
              <span v-else class="badge g">Bugün</span>
              <span v-if="ertele(p)" class="badge b" style="margin-left:6px">Yağmur var, sulamayı ertele</span>
            </div>
            <button :class="ertele(p) ? 'btn2' : 'btn'" :disabled="busyId === p.user_plant_id" @click="sulandi(p)">Sulandı</button>
          </div>
          <div v-if="!loading && !plants.length && !plantsError" class="sub">Harika, her şey yolunda.</div>
        </div>

        <div class="card">
          <h2>Bugünün hatırlatmaları</h2>
          <div v-if="hatirDurum === 'yukleniyor'" class="sub">Yükleniyor…</div>
          <div v-else-if="hatirDurum === 'hata'" class="info" role="status">
            Hatırlatmalar şu an alınamadı.
            <button class="btn2" style="margin-left:8px;min-height:36px" @click="loadHatirlatma">Tekrar dene</button>
          </div>
          <template v-else>
            <div v-for="h in hatirlatmalar" :key="h.id" class="row">
              <div><b>{{ h.bitki }}</b><div class="sub">{{ h.message }}</div></div>
              <span v-if="h.fark < 0" class="badge r">{{ -h.fark }} gün gecikti</span>
              <span v-else class="badge g">{{ hatirTur[h.reminder_type] || 'Hatırlatma' }}</span>
            </div>
            <div v-if="!hatirlatmalar.length" class="sub">Bugün için hatırlatma yok.</div>
          </template>
        </div>

        <div class="card">
          <h2>Risk uyarıları</h2>
          <div v-if="riskDurum === 'yukleniyor'" class="sub">Hava ve hastalık riski hesaplanıyor…</div>
          <div v-else-if="riskDurum === 'hata'" class="info" role="status">
            Risk bilgisi şu an alınamadı.
            <button class="btn2" style="margin-left:8px;min-height:36px" @click="loadRisk">Tekrar dene</button>
          </div>
          <template v-else>
            <div v-for="r in riskler" :key="r.key" style="background:#FEF0DC;border-radius:12px;padding:14px;margin-bottom:10px">
              <span class="badge o">{{ r.hastalik }} riski</span>
              <div style="margin:8px 0 4px;font-size:14px"><b>{{ r.bitki }}</b> · {{ r.zaman }}</div>
              <div style="font-size:14px">{{ r.mesaj }}</div>
              <div v-if="r.ic" class="note" style="margin-top:4px">İç mekân bitkisi: dış hava etkisi sınırlıdır.</div>
            </div>
            <div v-if="!riskler.length" class="sub">Şu an bitkilerin için hava kaynaklı bir risk görünmüyor.</div>
            <div class="note" style="margin-top:6px">{{ riskNot || 'Risk uyarıları tahmindir, kesin değildir.' }}</div>
          </template>
        </div>
      </div>

      <div class="col2">
        <div v-if="forecast" class="card">
          <h2>Hava durumu · {{ city }}</h2>
          <div style="font-size:40px;font-weight:700">
            {{ forecast.current.temperature_c }}°C
            <span style="font-size:15px;font-weight:500;color:#55635A">Nem %{{ forecast.current.humidity }}</span>
          </div>
          <div style="display:flex;gap:10px;margin-top:14px;flex-wrap:wrap">
            <div v-for="d in forecast.daily.slice(0, 3)" :key="d.date" class="badge b" style="flex:1;text-align:center;padding:10px;min-width:90px">
              {{ gunAdi(d.date) }}<br />{{ d.temp_min_c }}–{{ d.temp_max_c }}°C
            </div>
          </div>
          <div v-for="w in forecast.warnings" :key="w.type + w.date" class="row">
            <div>
              <span class="badge" :class="uyariRozet[w.type]?.[0] || 'b'">{{ uyariRozet[w.type]?.[1] || 'Uyarı' }}</span>
              <div style="font-size:14px;margin-top:6px"><b>{{ tarihEtiketi(w.date) }}:</b> {{ uyariMesaji(w.message) }}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </template>
</template>
