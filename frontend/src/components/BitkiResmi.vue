<script setup>
// Gösterim sırası: kullanıcının fotoğrafı, yoksa türün resmi, o da yoksa (ya da açılmıyorsa) yaprak simgesi
import { ref, computed, watch } from 'vue'
import { dosyaAdresi } from '@/api/client'
import AppIcon from '@/components/AppIcon.vue'

const props = defineProps({
  foto: { type: String, default: null },
  turResmi: { type: String, default: null },
  kaynak: { type: String, default: null }, // yazar ve lisans; verilirse yalnızca tür resminin altında yazar
  kaynakUrl: { type: String, default: null },
  alt: { type: String, default: '' },
  yukseklik: { type: Number, default: 130 },
  simge: { type: Number, default: 44 },
  kenarBosluk: { type: Number, default: 0 }, // kaynak yazısının soldan boşluğu
})
const acilmayan = ref([])
watch(() => [props.foto, props.turResmi], () => (acilmayan.value = []))
const yol = computed(() => [props.foto, props.turResmi].find((y) => y && !acilmayan.value.includes(y)) || null)
const turGosteriliyor = computed(() => !!yol.value && yol.value === props.turResmi)
</script>

<template>
  <div>
    <div class="plant-img" :style="{ height: `${yukseklik}px` }">
      <img v-if="yol" :key="yol" :src="dosyaAdresi(yol)" :alt="alt" loading="lazy" @error="acilmayan.push(yol)" />
      <AppIcon v-else name="leaf" :size="simge" />
    </div>
    <div v-if="turGosteriliyor && kaynak" class="note" :style="{ padding: `6px ${kenarBosluk}px 0`, fontSize: '12px' }">
      Tür resmi: <a v-if="kaynakUrl" :href="kaynakUrl" target="_blank" rel="noopener" class="lnk">{{ kaynak }}</a><template v-else>{{ kaynak }}</template>
    </div>
  </div>
</template>
