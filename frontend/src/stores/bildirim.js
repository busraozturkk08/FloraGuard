import { defineStore } from 'pinia'
import { plantsApi, riskApi, weatherApi, reminderApi } from '@/api/client'
import { useAuthStore } from './auth'
import { tarihEtiketi, uyariMesaji, gunFarki } from '@/utils/format'

// Bildirim zili için: bugün sulanacaklar, hava x hastalık riskleri, hava uyarıları.
// NOT: Hatırlatma (M-02) ucu backend'de hazır olunca buraya eklenecek.
export const useBildirimStore = defineStore('bildirim', {
  state: () => ({ sulama: 0, hatirlatma: [], riskler: [], hava: [], yuklendi: 0, yukleniyor: false }),
  getters: {
    sayi: (s) => (s.sulama > 0 ? 1 : 0) + s.hatirlatma.length + s.riskler.length + s.hava.length,
  },
  actions: {
    async yukle(zorla = false) {
      const auth = useAuthStore()
      if (auth.role !== 'user' || this.yukleniyor) return
      if (!zorla && Date.now() - this.yuklendi < 60000) return
      this.yukleniyor = true
      try {
        const [bekleyen, tum, hat] = await Promise.all([
          plantsApi.needingWater(auth.user.id).catch(() => []),
          plantsApi.list().catch(() => []),
          reminderApi.list().catch(() => []),
        ])
        this.sulama = bekleyen.length
        // GEÇİCİ: backend herkesin bitkisini döndürüyor (B-08), ad ile süzülüyor
        const benim = tum.filter((p) => p.owner_name === auth.user.full_name && p.is_active !== false)

        const ad = Object.fromEntries(benim.map((p) => [p.user_plant_id, p.nickname]))
        this.hatirlatma = hat
          .filter((x) => gunFarki(x.remind_date) === 0)
          .map((x) => ({ key: 'h' + x.id, plantId: x.user_plant_id, bitki: ad[x.user_plant_id] || 'Bitki', mesaj: x.message }))

        const sonuc = await Promise.allSettled(benim.map((p) => riskApi.plantForecast(p.user_plant_id)))
        const liste = []
        sonuc.forEach((r) => {
          if (r.status !== 'fulfilled') return
          const pl = r.value
          const gorulen = new Set()
          pl.days.forEach((d) =>
            (d.risks || []).forEach((x) => {
              if (!x.is_risky || gorulen.has(x.disease_id)) return
              gorulen.add(x.disease_id)
              liste.push({
                key: `${pl.user_plant_id}-${x.disease_id}`,
                plantId: pl.user_plant_id,
                bitki: pl.nickname,
                hastalik: x.disease_name,
                zaman: d.label === 'şu an' ? 'Şu an' : tarihEtiketi(String(d.date).slice(0, 10)),
              })
            }),
          )
        })
        this.riskler = liste

        const sehir = bekleyen.find((p) => p.city)?.city || benim[0]?.city || 'İstanbul'
        try {
          const f = await weatherApi.forecast(sehir)
          this.hava = (f.warnings || []).map((w) => ({
            key: w.type + w.date,
            type: w.type,
            zaman: tarihEtiketi(w.date),
            mesaj: uyariMesaji(w.message),
          }))
        } catch {
          this.hava = [] // hava servisi çökerse bildirimler yine çalışır (H-05)
        }
        this.yuklendi = Date.now()
      } finally {
        this.yukleniyor = false
      }
    },
  },
})
