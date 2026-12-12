// Sulama tarihini "Bugün / Yarın / 3 gün sonra / 2 gün gecikti" gibi gösterir
export function sulamaMetni(iso) {
  if (!iso) return { text: 'Henüz planlanmadı', cls: 'g' }
  const d = new Date(iso)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  d.setHours(0, 0, 0, 0)
  const diff = Math.round((d - today) / 86400000)
  if (diff < 0) return { text: `${-diff} gün gecikti`, cls: 'r' }
  if (diff === 0) return { text: 'Bugün', cls: 'g' }
  if (diff === 1) return { text: 'Yarın', cls: 'b' }
  return { text: `${diff} gün sonra`, cls: 'b' }
}

export const isikMetni = { low: 'Az ışık', medium: 'Orta ışık', high: 'Bol ışık' }
export const konumTipiMetni = { indoor: 'İç mekan', outdoor: 'Dış mekan' }

// 'YYYY-MM-DD' -> "11 Aralık Cuma"
export function tarihEtiketi(date) {
  return new Date(`${date}T00:00:00`).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' })
}
// 'YYYY-MM-DD' -> "Cuma"
export function gunAdi(date) {
  return new Date(`${date}T00:00:00`).toLocaleDateString('tr-TR', { weekday: 'long' })
}
// Hava servisi mesajının başındaki ham tarihi ("2026-12-11: ") atar
export const uyariMesaji = (m) => (m || '').replace(/^\d{4}-\d{2}-\d{2}:\s*/, '')
export const uyariRozet = { rain: ['b', 'Yağmur'], frost: ['r', 'Don uyarısı'], heat: ['o', 'Sıcak dalgası'] }

// ISO tarih -> "3 Aralık 2026"
export const kisaTarih = (iso) =>
  iso ? new Date(iso).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }) : '—'
export const teshisKaynak = (s) =>
  ({ symptom: 'Belirti', symptoms: 'Belirti', photo: 'Fotoğraf', image: 'Fotoğraf', api: 'Fotoğraf' })[s] || s || ''

// Sulama tarihine kaç gün var? (geçmişse negatif, tarih yoksa null)
export function gunFarki(iso) {
  if (!iso) return null
  const d = new Date(iso)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  d.setHours(0, 0, 0, 0)
  return Math.round((d - today) / 86400000)
}
