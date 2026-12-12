<script setup>
import { useRoute } from 'vue-router'
const route = useRoute()
</script>

<template>
  <div>
    <h1>{{ route.meta.title }}</h1>
    <div class="sub">Bu ekran sıradaki adımlarda kodlanacak.</div>
  </div>
  <div class="card">
    <span class="badge g">Gereksinimler</span>
    <div style="margin-top:8px;font-size:14px">{{ route.meta.req }}</div>
  </div>
</template>
