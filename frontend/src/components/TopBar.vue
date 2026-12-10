<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import AppIcon from './AppIcon.vue'

defineEmits(['toggle'])
const auth = useAuthStore()
const router = useRouter()
const q = ref('')

function cikis() {
  auth.logout()
  router.push({ name: 'giris' })
}
</script>

<template>
  <header class="topbar">
    <button class="hamb" title="Menüyü aç/kapat" aria-label="Menüyü aç/kapat" @click="$emit('toggle')">
      <AppIcon name="menu" />
    </button>
    <div class="srch">
      <AppIcon name="search" />
      <input v-model="q" type="text" aria-label="Ara" placeholder="Bitki, tür veya hastalık ara" />
    </div>

    <div class="right">
      <template v-if="!auth.isLoggedIn">
        <RouterLink to="/giris" class="btn2">Giriş Yap</RouterLink>
        <RouterLink to="/kayit" class="btn">Kayıt Ol</RouterLink>
      </template>
      <template v-else>
        <button class="iconbtn" aria-label="Bildirimler"><AppIcon name="bell" /></button>
        <div class="prof">
          <button class="pbtn" aria-haspopup="true">
            <span class="av">{{ auth.initials }}</span>{{ auth.user.full_name }}
            <span class="note">{{ auth.isAdmin ? 'Yönetici' : 'Kullanıcı' }}</span>
          </button>
          <div class="menu">
            <div class="in">
              <div class="mh"><b>{{ auth.user.full_name }}</b><div class="note">{{ auth.user.email }}</div></div>
              <a href="#" @click.prevent><AppIcon name="user" />Profil Bilgileri</a>
              <a href="#" @click.prevent><AppIcon name="lock" />Şifre Değiştir</a>
              <button class="mi out" @click="cikis"><AppIcon name="out" />Çıkış Yap</button>
            </div>
          </div>
        </div>
      </template>
    </div>
  </header>
</template>
