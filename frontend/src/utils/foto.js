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
