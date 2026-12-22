// Fotoğraf yükleme yardımcıları (N-04: boyut ve tür sınırı arayüzde de kontrol edilir)
export const MAX_BYTES = 5 * 1024 * 1024

export function fotoDogrula(file) {
  if (!file) return 'Lütfen bir fotoğraf seç.'
  if (!['image/jpeg', 'image/png'].includes(file.type)) return 'Yalnızca JPG veya PNG fotoğraf yükleyebilirsin.'
  if (file.size > MAX_BYTES) return 'Fotoğraf en fazla 5 MB olabilir.'
  return ''
}

export const dosyaOku = (file) =>
  new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(r.result) // "data:image/jpeg;base64,..." (backend başlığı kendisi atar)
    r.onerror = () => reject(Object.assign(new Error(), { userMessage: 'Fotoğraf okunamadı.' }))
    r.readAsDataURL(file)
  })

// Bitki fotoğrafını yüklemeden önce küçültür: telefon fotoğrafları 5 MB sınırını aşabilir.
// Yeniden çizildiği için fotoğraftaki konum (GPS) bilgisi de sunucuya gitmez.
export async function fotoKucult(file, enFazla = 1200) {
  let resim
  try {
    resim = await createImageBitmap(file)
  } catch {
    throw Object.assign(new Error(), { userMessage: 'Fotoğraf açılamadı. Başka bir JPG ya da PNG dene.' })
  }
  const oran = Math.min(1, enFazla / Math.max(resim.width, resim.height))
  const tuval = document.createElement('canvas')
  tuval.width = Math.max(1, Math.round(resim.width * oran))
  tuval.height = Math.max(1, Math.round(resim.height * oran))
  const c = tuval.getContext('2d')
  c.fillStyle = '#fff' // saydam PNG'de arka plan siyah çıkmasın
  c.fillRect(0, 0, tuval.width, tuval.height)
  c.drawImage(resim, 0, 0, tuval.width, tuval.height)
  resim.close()
  return tuval.toDataURL('image/jpeg', 0.85)
}

// Gateway'in kaydettiği satırdaki ham servis cevabını (llm_raw_result) açar
export function ragVeri(satir) {
  let raw = satir?.llm_raw_result
  if (typeof raw === 'string') {
    try { raw = JSON.parse(raw) } catch { raw = null }
  }
  const ic = raw?.data && typeof raw.data === 'object' ? raw.data : raw || {}
  return { ...ic, source: ic.source ?? raw?.source }
}

export const yuzde = (v) => (v == null ? '—' : `%${Math.round(Number(v) * 100)}`)
