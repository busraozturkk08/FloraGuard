import { defineStore } from 'pinia'
import { authApi } from '@/api/client'

const TOKEN_KEY = 'fg_token'
const USER_KEY = 'fg_user'

function readUser() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY))
  } catch {
    return null
  }
}

export const useAuthStore = defineStore('auth', {
  state: () => ({
    token: localStorage.getItem(TOKEN_KEY) || '',
    user: readUser(),
  }),
  getters: {
    isLoggedIn: (s) => !!s.token && !!s.user,
    role: (s) => s.user?.role || 'guest', // guest | user | admin
    isAdmin() { return this.role === 'admin' },
    firstName: (s) => (s.user?.full_name || '').split(' ')[0],
    initials: (s) =>
      (s.user?.full_name || '?')
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((p) => p[0].toLocaleUpperCase('tr-TR'))
        .join(''),
  },
  actions: {
    async login(email, password) {
      const { token, user } = await authApi.login(email, password)
      this.token = token
      this.user = user
      localStorage.setItem(TOKEN_KEY, token)
      localStorage.setItem(USER_KEY, JSON.stringify(user))
    },
    async register(fullName, email, password) {
      await authApi.register(fullName, email, password)
      await this.login(email, password)
    },
    async updateProfile(body) {
      this.user = await authApi.updateProfile(body)
      localStorage.setItem(USER_KEY, JSON.stringify(this.user))
    },
    logout() {
      this.token = ''
      this.user = null
      localStorage.removeItem(TOKEN_KEY)
      localStorage.removeItem(USER_KEY)
    },
  },
})
