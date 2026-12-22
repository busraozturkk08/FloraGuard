# FloraGuard Arayüzü

Vue 3 + Vite ile yazılmış sunum katmanı. Veriye yalnızca Gateway (`backend/`) üzerinden ulaşır; servisleri ve dış API'leri doğrudan çağırmaz.

## Çalıştırma

Tüm sistemi birlikte başlatmak için kökteki [README](../README.md) dosyasına bakın. Yalnızca arayüz:

```bash
npm install
npm run dev      # geliştirme sunucusu
npm run build    # dist/ klasörüne derleme
```

Gateway adresi `VITE_API_URL` ile değişir (varsayılan `http://localhost:3000/api`, örnek: `.env.example`).

## Klasörler

| Klasör | İçerik |
|---|---|
| `src/api/client.js` | Gateway'e giden bütün istekler; token burada eklenir |
| `src/views/` | Ekranlar (`Yonetici*` ile başlayanlar yönetici ekranları) |
| `src/components/`, `src/layouts/` | Ortak parçalar ve sayfa düzeni |
| `src/stores/` | Oturum ve bildirim durumu (Pinia) |
| `src/router/` | Sayfa adresleri ve rol kontrolü |
| `src/utils/` | Biçimlendirme ve fotoğraf yardımcıları |
