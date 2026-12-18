<script setup>
import { ref } from 'vue'

defineProps({ busy: Boolean })
const emit = defineEmits(['kaydet', 'vazgec'])
const ml = ref(250)
const not = ref('')
const hata = ref('')

function gonder() {
  hata.value = ''
  const n = Number(ml.value)
  if (!Number.isInteger(n) || n <= 0 || n > 10000) {
    hata.value = "Su miktarı 0'dan büyük, en fazla 10000 ml olan bir tam sayı olmalı."
    return
  }
  emit('kaydet', { amount_ml: n, ...(not.value.trim() ? { note: not.value.trim() } : {}) })
}
</script>

<template>
  <form class="card" style="display:flex;flex-direction:column;gap:12px;background:#F6F8F3" @submit.prevent="gonder">
    <div style="font-weight:600">Sulama kaydı</div>
    <div class="field"><label for="ml">Su miktarı (ml)</label><input id="ml" v-model="ml" class="inp" type="number" min="1" max="10000" /></div>
    <div class="field"><label for="snot">Not (isteğe bağlı)</label><input id="snot" v-model="not" class="inp" type="text" maxlength="255" placeholder="Örn. Toprak kuruydu" /></div>
    <div v-if="hata" class="err" role="alert">{{ hata }}</div>
    <div style="display:flex;gap:10px;flex-wrap:wrap">
      <button class="btn" :disabled="busy">{{ busy ? 'Kaydediliyor…' : 'Kaydet' }}</button>
      <button type="button" class="btn2" @click="emit('vazgec')">Vazgeç</button>
    </div>
  </form>
</template>
