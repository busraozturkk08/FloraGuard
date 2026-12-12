<script setup>
defineProps({ name: { type: String, required: true }, size: { type: Number, default: 22 } })
const paths = {
  home: 'M3 11l9-8 9 8v10H3z',
  leaf: 'M5 19c0-8 5-13 14-14 0 9-5 14-14 14zM5 19l7-7',
  calendar: 'M4 6h16v14H4zM4 10h16M9 3v4M15 3v4',
  cloud: 'M7 18h10a4 4 0 000-8 6 6 0 00-11.5 1.5A3.3 3.3 0 007 18z',
  plus: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
  camera: 'M4 8h4l2-3h4l2 3h4v11H4zM12 17a3.5 3.5 0 100-7 3.5 3.5 0 000 7z',
  book: 'M5 4h11a3 3 0 013 3v13H8a3 3 0 01-3-3zM5 17a3 3 0 013-3h11',
  link: 'M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1',
  chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  bell: 'M6 16V11a6 6 0 0112 0v5l2 2H4zM10 21h4',
  search: 'M11 18a7 7 0 100-14 7 7 0 000 14zM21 21l-5-5',
  menu: 'M4 6h16M4 12h16M4 18h16',
  user: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-4 3.5-7 8-7s8 3 8 7',
  out: 'M9 4H4v16h5M16 8l4 4-4 4M20 12H9',
  lock: 'M6 11h12v9H6zM8 11V8a4 4 0 018 0v3',
}
</script>

<template>
  <svg class="i" :width="size" :height="size" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path :d="paths[name]" />
  </svg>
</template>
