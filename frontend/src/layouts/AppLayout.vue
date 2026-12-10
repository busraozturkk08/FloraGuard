<script setup>
import { ref } from 'vue'
import SideNav from '@/components/SideNav.vue'
import TopBar from '@/components/TopBar.vue'

const collapsed = ref(localStorage.getItem('fg_menu_collapsed') === '1')
function toggle() {
  collapsed.value = !collapsed.value
  localStorage.setItem('fg_menu_collapsed', collapsed.value ? '1' : '0')
}
</script>

<template>
  <div class="app" :class="{ collapsed }">
    <SideNav />
    <div class="col">
      <TopBar @toggle="toggle" />
      <main class="main"><RouterView /></main>
    </div>
  </div>
</template>
