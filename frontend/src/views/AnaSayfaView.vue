<script setup>
import { ref, computed, onMounted } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { plantsApi, wateringApi, weatherApi } from '@/api/client'
import { gunAdi, tarihEtiketi, uyariMesaji, uyariRozet } from '@/utils/format'

const auth = useAuthStore()

// ---- Kullanıcı verisi ----
const plants = ref([])
const forecast = ref(null)
const plantsError = ref('')
const weatherError = ref('')
const loading = ref(false)
const busyId = ref(null)

const city = computed(() => plants.value.find((p) => p.city)?.city || 'İstanbul')

async function load() {
  loading.value = true
  try {
    plants.value = await plantsApi.needingWater(auth.user.id)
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
}

async function sulandi(p) {
  busyId.value = p.user_plant_id
  plantsError.value = ''
  try {
    // amount_ml backend'de zorunlu; şimdilik 250 ml varsayılan
    await wateringApi.create({ user_plant_id: p.user_plant_id, amount_ml: 250 })
    plants.value = plants.value.filter((x) => x.user_plant_id !== p.user_plant_id)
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
// H-02: yağmur varsa dış mekân bitkisinin sulaması ertelenir (kullanıcıya söylenir)
function ertele(p) {
  const yagis = forecast.value?.daily?.[0]?.rain_mm ?? 0
  return p.location_type === 'outdoor' && p.city === city.value && yagis >= 1
}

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
