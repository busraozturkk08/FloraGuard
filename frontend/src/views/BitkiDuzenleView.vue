<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { plantsApi, locationsApi, hazirDegil } from '@/api/client'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const id = computed(() => route.params.id)

const plant = ref(null)
const locations = ref([])
const nickname = ref('')
const locationId = ref(null) // konum id'si ya da 'yeni'
const yeni = ref({ name: '', location_type: 'indoor', city: '' })
const loading = ref(true)
const saving = ref(false)
const error = ref('')
const hata = ref('')

onMounted(async () => {
  try {
    const [p, loc] = await Promise.all([plantsApi.get(id.value), locationsApi.list()])
    // GEÇİCİ: bitki sahipliği ad eşleşmesiyle kontrol ediliyor (B-08)
    if (p.owner_name !== auth.user.full_name) throw Object.assign(new Error(), { userMessage: 'Bu bitkiye erişim yetkin yok.' })
    plant.value = p
    locations.value = loc.filter((l) => l.user_id === auth.user.id)
    nickname.value = p.nickname
    const mevcut = locations.value.find((l) => l.name === p.location_name && l.city === p.city)
    locationId.value = mevcut ? mevcut.id : locations.value[0]?.id ?? 'yeni'
  } catch (e) {
    error.value = e.userMessage || 'Bitki yüklenemedi.'
  } finally {
    loading.value = false
  }
})

async function kaydet() {
  hata.value = ''
  if (!nickname.value.trim()) return (hata.value = 'Takma ad boş bırakılamaz.')
  if (locationId.value === 'yeni' && (!yeni.value.name.trim() || !yeni.value.city.trim()))
    return (hata.value = 'Yeni konum için ad ve şehir gir.')
  saving.value = true
  try {
    if (locationId.value === 'yeni') {
      const loc = await locationsApi.create({
        user_id: auth.user.id, name: yeni.value.name.trim(), location_type: yeni.value.location_type, city: yeni.value.city.trim(),
      })
      locations.value.push(loc)
      locationId.value = loc.id
    }
    await plantsApi.update(id.value, { nickname: nickname.value.trim(), location_id: locationId.value })
    router.push({ name: 'bitki-detay', params: { id: id.value } })
  } catch (e) {
    // Backend PATCH ucu şu an yalnızca watering_interval_days kabul ediyor
    const desteklenmiyor = e.response?.status === 400 && String(e.response?.data?.message || '').includes('watering_interval_days')
    hata.value = desteklenmiyor || hazirDegil(e) ? 'Bitki adı ve konum güncelleme için backend desteği henüz hazır değil.' : e.userMessage
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div><RouterLink :to="`/bitkilerim/${id}`" class="lnk" style="font-size:14px;text-decoration:none">← Bitki detayı</RouterLink></div>
  <div class="top"><div><h1>Bitki Düzenle</h1><div v-if="plant" class="sub">{{ plant.species_name }}</div></div></div>

  <div v-if="loading" class="sub">Yükleniyor…</div>
  <div v-else-if="error" class="err" role="alert">{{ error }}</div>

  <form v-else class="card" style="display:flex;flex-direction:column;gap:16px;max-width:560px" @submit.prevent="kaydet">
    <div v-if="hata" class="err" role="alert">{{ hata }}</div>
    <div class="field">
      <label for="takma">Takma ad</label>
      <input id="takma" v-model="nickname" class="inp" type="text" maxlength="100" />
    </div>
    <div>
      <div style="font-weight:600;font-size:13px;margin-bottom:8px">Konum</div>
      <div class="chips">
        <button v-for="l in locations" :key="l.id" type="button" class="tab" :class="{ on: locationId === l.id }" @click="locationId = l.id">{{ l.name }} · {{ l.city }}</button>
        <button type="button" class="tab" :class="{ on: locationId === 'yeni' }" @click="locationId = 'yeni'">+ Yeni konum</button>
      </div>
    </div>
    <div v-if="locationId === 'yeni'" style="display:flex;flex-direction:column;gap:12px;background:#F6F8F3;border-radius:12px;padding:14px">
      <div class="field"><label for="kad">Konum adı</label><input id="kad" v-model="yeni.name" class="inp" type="text" placeholder="Balkon" /></div>
      <div class="field"><label for="ktip">Konum tipi</label>
        <select id="ktip" v-model="yeni.location_type" class="inp"><option value="indoor">İç mekan</option><option value="outdoor">Dış mekan</option></select></div>
      <div class="field"><label for="kcity">Şehir (hava durumu için)</label><input id="kcity" v-model="yeni.city" class="inp" type="text" placeholder="İstanbul" /></div>
    </div>
    <div class="note">Sulama sıklığını Sulama Takvimi ekranından değiştirebilirsin.</div>
    <div style="display:flex;gap:10px;flex-wrap:wrap">
      <button class="btn" :disabled="saving">{{ saving ? 'Kaydediliyor…' : 'Kaydet' }}</button>
      <RouterLink :to="`/bitkilerim/${id}`" class="btn2">İptal</RouterLink>
    </div>
  </form>
</template>
