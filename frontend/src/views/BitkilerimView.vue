<script setup>
import { ref, computed, onMounted } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { plantsApi } from '@/api/client'
import { sulamaMetni } from '@/utils/format'
import AppIcon from '@/components/AppIcon.vue'

const auth = useAuthStore()
const plants = ref([])
const loading = ref(true)
const error = ref('')
const q = ref('')
const konum = ref('Tümü')

async function load() {
  loading.value = true
  error.value = ''
  try {
    const all = await plantsApi.list()
    // GEÇİCİ: backend şu an herkesin bitkisini döndürüyor (B-08).
    // Backend düzelince bu süzme kaldırılacak.
    plants.value = all.filter((p) => p.owner_name === auth.user.full_name && p.is_active !== false)
  } catch (e) {
    error.value = e.userMessage
  } finally {
    loading.value = false
  }
}

const konumlar = computed(() => ['Tümü', ...new Set(plants.value.map((p) => p.location_name))])
const gorunen = computed(() => {
  const s = q.value.trim().toLocaleLowerCase('tr-TR')
  return plants.value.filter(
    (p) =>
      (konum.value === 'Tümü' || p.location_name === konum.value) &&
      (!s || `${p.nickname} ${p.species_name}`.toLocaleLowerCase('tr-TR').includes(s)),
  )
})

onMounted(load)
</script>

<template>
  <div class="top">
    <div>
      <h1>Bitkilerim</h1>
      <div class="sub">{{ plants.length }} bitki</div>
    </div>
    <RouterLink to="/bitkilerim/yeni" class="btn">+ Bitki Ekle</RouterLink>
  </div>

  <div v-if="error" class="err" role="alert">
    {{ error }} <button class="btn2" style="margin-left:8px;min-height:36px" @click="load">Tekrar dene</button>
  </div>

  <template v-if="plants.length">
    <div style="display:flex;gap:12px;flex-wrap:wrap;align-items:center">
      <input v-model="q" class="inp" type="text" aria-label="Bitki ara" placeholder="Ada veya türe göre ara" style="flex:1;min-width:220px" />
      <div class="chips">
        <button v-for="k in konumlar" :key="k" class="tab" :class="{ on: konum === k }" @click="konum = k">{{ k }}</button>
      </div>
    </div>

    <div v-if="gorunen.length" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:20px">
      <RouterLink v-for="p in gorunen" :key="p.user_plant_id" :to="`/bitkilerim/${p.user_plant_id}`" class="card" style="padding:0;overflow:hidden">
        <div class="plant-img"><AppIcon name="leaf" :size="44" /></div>
        <div style="padding:16px">
          <div style="display:flex;justify-content:space-between;align-items:start;gap:8px">
            <b>{{ p.nickname }}</b><span class="badge g">{{ p.location_name }}</span>
          </div>
          <div class="sub">{{ p.species_name }}</div>
          <div style="margin-top:10px;font-size:13px">
            Sonraki sulama: <span class="badge" :class="sulamaMetni(p.next_watering_date).cls">{{ sulamaMetni(p.next_watering_date).text }}</span>
          </div>
        </div>
      </RouterLink>
    </div>
    <div v-else class="card"><div class="sub">Aramana uyan bitki bulunamadı.</div></div>
  </template>

  <div v-else-if="!loading && !error" class="card" style="text-align:center;padding:40px">
    <h2>Henüz bitkin yok</h2>
    <div class="sub" style="margin-bottom:16px">İlk bitkini ekleyip bakım takibine başla.</div>
    <RouterLink to="/bitkilerim/yeni" class="btn">+ Bitki Ekle</RouterLink>
  </div>
  <div v-else-if="loading" class="sub">Yükleniyor…</div>
</template>
