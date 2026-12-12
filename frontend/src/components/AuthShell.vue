<script setup>
import AppIcon from './AppIcon.vue'
defineProps({ promo: String })
</script>

<template>
  <div class="app">
    <div class="auth">
      <div class="auth-promo">
        <div class="logo" style="color:#fff;padding:0"><AppIcon name="leaf" :size="26" /><span>FloraGuard</span></div>
        <div style="font-size:32px;font-weight:700;max-width:420px">{{ promo }}</div>
        <div style="font-size:15px;max-width:420px;line-height:1.6">Sulama takibi, hava uyarıları ve fotoğrafla hastalık teşhisi tek yerde.</div>
      </div>
      <div class="auth-form"><div class="auth-box"><slot /></div></div>
    </div>
  </div>
</template>
