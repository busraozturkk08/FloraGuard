## Backend Kurulumu ve Çalıştırma

### 1. Gereksinimler
* **Node.js** (v22+ / v26 önerilir)
* **PostgreSQL** (varsayılan port: `5432`)

### 2. Veritabanı Hazırlığı
1. PostgreSQL üzerinde `floraguard` adında bir veritabanı oluşturun.
2. Aşağıdaki **Veritabanı → Kurulum sırası** tablosundaki dosyaları sırayla çalıştırın.

### 3. Bağımlılıkların Kurulması
`backend` dizinine geçip paketleri yükleyin:

```bash
cd backend
npm install
```

*(Not: `npm install` doğrudan `backend/package.json` içindeki `dependencies` ve `devDependencies` alanlarını okuyarak `express`, `pg`, `dotenv`, `bcryptjs`, `jsonwebtoken`, `cors` ve `nodemon` paketlerinin tamamını tek seferde kurar.)*

Backend klasöründeki `.env.example` dosyasının bir kopyasını oluşturup adını `.env` yapın ve kendi PostgreSQL şifreniz ile `JWT_SECRET` değerinizi girin.

## Veritabanı (PostgreSQL 17)

15 tablolu, 3NF'e uygun ilişkisel şema. Tüm SQL dosyaları `database/` klasöründedir.

![ER diyagramı](database/ER_diyagrami.png)

### Kurulum sırası
Boş bir `floraguard` veritabanında, pgAdmin Query Tool ile sırayla çalıştırın:

| Sıra | Dosya | İçerik |
|---|---|---|
| 1 | `tablolar.sql` | 15 tablo, anahtarlar, kısıtlar (içinde DROP var, sadece boş veritabanında çalıştırın) |
| 2 | `seed.sql` | 50 tür, 14 hastalık, tür-hastalık ilişkileri, test kullanıcıları, bitkiler, sulama kayıtları, hava verisi |
| 3 | `views.sql` | 5 view (maskeli kullanıcı görünümü dahil) |
| 4 | `functions.sql` | 4 kullanıcı tanımlı fonksiyon |
| 5 | `procedures.sql` | 3 stored procedure |
| 6 | `triggers.sql` | 3 trigger |
| 7 | `indexes.sql` | Performans index'leri |
| 8 | `roles.sql` | Roller ve yetkiler (yetkilendirme + maskeleme) |
| 9 | `seed_ek.sql` | Teşhis, bitki tanıma ve risk uyarısı örnek verisi |
| 10 | `seed_ek2.sql` | Toprak tipleri, hatırlatmalar, hastalık İngilizce adları, belirtiler, API anahtarları |
| 11 | `migration_belirti_teshisi.sql` | Belirtiyle teşhis için `diagnoses` tablosuna `source` (photo/symptom) alanı; belirtili teşhiste fotoğraf zorunlu değil |
| 12 | `migration_fotograflar.sql` | Hazır türlerin resimleri. Kurulu veritabanında da bir kez çalıştırılır: resim alanlarını kendisi ekler |
| - | `migration_tur_kontrol.sql` | Yalnızca eskiden kurulmuş veritabanları için: `species.needs_review` alanını ekler, örnek bitkilerin karışmış türlerini düzeltir |
| - | `rapor_sorgulari.sql` | Örnek rapor sorguları (isteğe bağlı, sadece okur) |

### Tablolar
| Tablo | Açıklama |
|---|---|
| `users` | Kullanıcılar (parola bcrypt hash olarak saklanır) |
| `locations` | Kullanıcının alanları (iç/dış mekân, şehir) |
| `species` | Bitki türleri kataloğu (sulama aralığı, ışık, toprak tipi, ortam) |
| `user_plants` | Kullanıcının bitkileri (isteğe bağlı bitkiye özel sulama aralığı) |
| `watering_logs` | Sulama kayıtları |
| `diseases` | Hastalıklar (belirtiler, tedavi, risk sıcaklık/nem eşikleri, dış API adı) |
| `species_diseases` | Türe yatkın hastalıklar (çoktan çoğa) |
| `symptoms` | Belirti kataloğu |
| `disease_symptoms` | Hastalık-belirti ilişkisi (çoktan çoğa) |
| `plant_identifications` | Fotoğrafla bitki tanıma kayıtları |
| `diagnoses` | Hastalık teşhisi kayıtları (fotoğraftan veya belirtiden, `source` alanı) |
| `weather_snapshots` | Hava durumu kayıtları |
| `risk_alerts` | Hava x hastalık risk uyarıları |
| `reminders` | Sulama ve hava durumuna göre sulama hatırlatmaları |
| `api_keys` | Public API anahtarları (yalnızca SHA-256 özeti saklanır) |

### Programlanabilir nesneler
- **View'lar:** `v_users_masked`, `v_user_plants_detail`, `v_watering_summary`, `v_latest_weather`, `v_species_diseases`
- **Fonksiyonlar:** `fn_next_watering_date`, `fn_disease_risk`, `fn_plants_needing_water`, `fn_validate_api_key`
- **Prosedürler:** `sp_add_user_plant`, `sp_log_watering`, `sp_generate_risk_alerts`
- **Trigger'lar:** `trg_watering_logs_after_insert` (sulama kaydı bitkinin son sulama zamanını günceller), `trg_weather_snapshots_after_insert` (yeni hava kaydı risk uyarısı ve hava durumuna göre sulama hatırlatması üretir), `trg_user_plants_refresh_reminder` (bitki eklenince, sulanınca ya da aralığı değişince sıradaki sulama hatırlatmasını yazar)

```sql
-- Bitki ekle (yanlış ortam kombinasyonu hata verir)
CALL sp_add_user_plant(1, 2, 'Salon Bitkim', CURRENT_DATE, NULL);

-- Sulama kaydet
CALL sp_log_watering(5, 250, 'Sabah sulaması');

-- Sıradaki sulama tarihi
SELECT fn_next_watering_date(5);

-- Hava kaydı ekle: risk uyarıları otomatik oluşur
INSERT INTO weather_snapshots (city, temperature_c, humidity, rain_mm) VALUES ('İstanbul', 22, 90, 0);
```

### Roller ve yetkilendirme
| Rol | Yetki |
|---|---|
| `floraguard_admin` | Tüm tablolarda tam yetki |
| `floraguard_app` | Backend'in kullandığı rol (okuma/yazma, `api_keys` dahil) |
| `floraguard_readonly` | Sadece okuma. `users` tablosunu görmez, `v_users_masked` view'ı ile maskeli e-posta görür. `api_keys` tablosuna erişemez. |

Roller repoda parolasız ve girişsiz (NOLOGIN) tanımlıdır. Backend'i yönetici (`postgres`) yerine en az yetkiyle çalıştırmak için kendi bilgisayarınızda `floraguard_app` rolüne giriş izni verin:

```sql
ALTER ROLE floraguard_app LOGIN PASSWORD 'kendi_parolaniz';
```

Sonra `backend/.env` içinde `DB_USER=floraguard_app` ve `DB_PASSWORD=kendi_parolaniz` yazın. Bu rol tabloları silemez veya değiştiremez, yalnızca uygulamanın okuma, yazma ve prosedür çağırma işlerini yapar. Parola ve `.env` repoya eklenmez.
- Kullanıcı silinirse alanları, bitkileri ve tüm kayıtları da silinir (`CASCADE`).
- Bir tür, kullanıcı bitkisi olarak kullanılıyorsa silinemez (`RESTRICT`).
- Tanıma/teşhis kaydındaki tür veya hastalık silinirse kayıt kalır, bağ boşalır (`SET NULL`).

### Test kullanıcıları
Tümünün parolası `Test1234`:
`admin@floraguard.com` (admin), `ayse@example.com`, `mehmet@example.com`, `zeynep@example.com`.
Test API anahtarları: `fg_test_ayse_key`, `fg_test_mehmet_key`.

### Hata kodları (backend için)
| Kod | Anlamı |
|---|---|
| 23505 | Tekil değer çakışması (ör. aynı e-posta) |
| 23503 | Yabancı anahtar ihlali |
| 23514 | CHECK kuralı ihlali |
| 23502 | Boş bırakılamaz alan |
| 42501 | Yetki yok |
| P0001 | Prosedürün kendi hatası (ör. iç mekân bitkisi dış mekâna eklenemez) |

## Servisler (SOA)

### 6 katmanlı mimari
![Mimari diyagramı](docs/mimari_diyagrami.png)

| Katman | Projedeki karşılığı |
|---|---|
| 1. Sunum | Vue.js arayüzü |
| 2. Gateway | `backend/` → `routes/`, `controllers/`, `middleware/` (JWT, yetki). Arayüz servislere yalnızca buradan ulaşır |
| 3. İş süreçleri (orkestrasyon) | `backend/services/` → ör. `riskCheckService.js` (Hava + Risk servislerini birleştirir), `dailyPlanService.js` |
| 4. Servis | `services/weather-service` (REST), `services/diagnosis-soap` (SOAP), `services/risk-grpc` (gRPC), `services/species-info-grpc` (gRPC), `services/plant-id-service` (REST) |
| 5. Veri erişim | `backend/repositories/`, `services/*/src/dataAccess/` |
| 6. Veritabanı | PostgreSQL (`database/`) |

### Servis listesi
| Servis | Protokol | Adres | Klasör | Gereksinimler |
|---|---|---|---|---|
| Hava Servisi | REST (Open-Meteo sarmalayıcı) | `http://localhost:4001` | `services/weather-service` | H-01, H-02, H-03, H-04, H-05 |
| Teşhis Servisi | SOAP 1.1 | `http://localhost:4002/soap/diagnosis?wsdl` | `services/diagnosis-soap` | D-01, D-02, D-05, D-06, D-07, D-08 |
| Risk Servisi | gRPC | `localhost:50051` | `services/risk-grpc` | R-01, R-02, R-03, R-04 |
| Bilgi Servisi | gRPC (Perenual sarmalayıcı) | `localhost:50052` | `services/species-info-grpc` | T-03 |
| Tanıma Servisi | REST (Plant.id sarmalayıcı) | `http://localhost:4000` | `services/plant-id-service` | N-01, N-02, N-04, D-03, D-04, D-05, D-07 |

Servis sözleşmeleri (A-03): `contracts/diagnosis.wsdl`, `contracts/risk.proto` ve `contracts/species_info.proto`.
Hazır API'ler: **Open-Meteo** (anahtar gerekmez; tahminler 30 dakika önbellekte tutulur) **Plant.id** (fotoğraftan tür ve hastalık) ve **Perenual** (listemizde olmayan türün bakım bilgisi).

#### Listede olmayan tür (T-03)
Bitki Ekle ekranında "Türüm listede yok" ile aranır: önce `species` tablosuna, sonuç yoksa Bilgi Servisi üzerinden Perenual'a bakılır. Kullanıcının seçtiği tür `species` tablosuna kaydedilir, sonraki aramalarda veritabanından gelir. Bu türler `needs_review = true` ile eklenir: kullanıcı hemen kullanır, yönetici değerleri sonradan kontrol eder. `backend/.env` içinde `PERENUAL_API_KEY` boşsa servis 2 örnek türle **sahte modda** çalışır. Perenual'ın sulama ya da ışık bilgisini vermediği türler eklenmez.

#### Bitki resimleri (B-05)
Ekranda önce kullanıcının yüklediği fotoğraf, yoksa türün resmi, o da yoksa yaprak simgesi görünür.
- **Hazır 50 tür:** resimler `backend/species-images/` içinde repodadır (Wikimedia Commons; yazar ve lisanslar [KAYNAKLAR.md](backend/species-images/KAYNAKLAR.md) dosyasında).
- **Perenual'dan eklenen tür:** resim, tür eklenirken Gateway tarafından indirilir, çünkü Perenual'ın verdiği adres 24 saat geçerlidir. Ücretsiz planda her türün resmi yoktur.
- **Kullanıcının fotoğrafı:** `backend/uploads/` içine kaydedilir, repoya girmez.

#### Tanıma Servisi (Plant.id) sözleşmesi
- `POST /identify` ve `POST /diagnose` (eski adlarıyla `/api/rag/identify`, `/api/rag/diagnose` de çalışır). Gövde: `{ "image_base64": "<base64 ya da data:image/...;base64,...>" }`
- Cevap `{ success, data }`; `data` içinde:
  - tanıma: `status` (`identified` / `not_recognized`), `confidence` (0–1), `species_id`, `species_name`, `low_confidence`, `message`, `candidates`
  - teşhis: `status` (`diagnosed` / `healthy` / `not_recognized`), `confidence`, `disease_id`, `disease_name`, `low_confidence`, `message`, `candidates`
  - `source`: `plant.id` ya da `mock`
- Tür eşleştirme sadece veritabanındaki 50 türle yapılır (tam ad, eski ad, cins ya da familya); listede yoksa `not_recognized` (yeni tür eklenmez). Hastalıklar `diseases.external_api_name` ile eşleştirilir; Plant.id bilimsel ad döndürdüğünde (ör. `Erysiphaceae` = külleme) karşılığı `services/plant-id-service/src/diseaseTaxa.js` dosyasından bulunur.
- `backend/.env` içinde `PLANT_ID_API_KEY` boşsa servis **sahte modda** çalışır (Plant.id'ye gitmez, örnek cevap döner).
- Servis veritabanına yazmaz; kaydı Gateway yapar. Gateway, fotoğrafı `image_base64` olarak bu servise iletmeli.

### Çalıştırma
Servisler veritabanı bilgilerini `backend/.env` dosyasından okur. PostgreSQL ayrıca açık olmalıdır.

**Tek komutla (önerilen):** proje kök klasöründe

```bash
npm install          # ilk seferde: concurrently paketini kurar
npm run install:all  # ilk seferde: yedi klasörün bağımlılıklarını kurar
npm run dev          # 5 servis + Gateway + arayüz aynı terminalde başlar
```

Her satırın başında hangi programdan geldiği yazar (`[hava]`, `[soap]`, `[grpc]`, `[bilgi]`, `[tanima]`, `[backend]`, `[web]`). Ctrl+C hepsini kapatır. Bir servis çökerse diğerleri çalışmaya devam eder; böylece H-05 (Hava Servisi kapalıyken uygulamanın devam etmesi) canlı gösterilebilir. Tüm servis testleri: `npm test`.

**Ayrı ayrı:** her servis ayrı bir terminalde çalışır.

```bash
# 1) Hava Servisi (harici paket yok)
cd services/weather-service && npm start

# 2) Teşhis Servisi (SOAP)
cd services/diagnosis-soap && npm install && npm start

# 3) Risk Servisi (gRPC)
cd services/risk-grpc && npm install && npm start

# 4) Bilgi Servisi (gRPC, Perenual)
cd services/species-info-grpc && npm install && npm start

# 5) Tanıma Servisi (Plant.id)
cd services/plant-id-service && npm install && npm start

# 6) Gateway
cd backend && npm install && npm run dev

# 7) Arayüz
cd frontend && npm install && npm run dev
```

Testler (veritabanı ve internet gerekmez): her servis klasöründe `npm test`.

### Gateway üzerinden yeni uçlar
Tümü `Authorization: Bearer <token>` ister.

| Metot | Uç | Açıklama |
|---|---|---|
| GET | `/api/weather/forecast?city=İzmir` | Anlık + 3 günlük tahmin ve uyarılar (yağmur, don, sıcak) |
| POST | `/api/weather/refresh` | (admin) Gövde `{ "city": "İzmir" }` ya da boş (tüm şehirler). Anlık değeri kaydeder; trigger risk uyarılarını ve hatırlatmaları üretir |
| GET | `/api/species/search?q=Acer` | Tür ara: önce veritabanı, yoksa Perenual (`external=1` ise doğrudan Perenual) |
| POST | `/api/species/import` | Gövde `{ "external_id": 12 }`; Perenual'daki türü kataloğa ekler |
| PATCH | `/api/species/:id/review` | (admin) Perenual'dan gelen türü "kontrol edildi" yapar (`needs_review: false`) |
| GET | `/api/daily-plan` | Bugün sulanacaklar ve yağmur yüzünden ertelenenler |
| PUT | `/api/users/me` | Gövde `{ "full_name", "email", "current_password" }` |
| PUT | `/api/users/me/password` | Gövde `{ "current_password", "new_password" }` |
| PATCH | `/api/plants/:id` | Gövde `{ "nickname", "location_id", "watering_interval_days" }`; yalnızca gönderilen alanlar değişir |
| PUT / DELETE | `/api/plants/:id/photo` | Bitkinin fotoğrafını yükler (gövde `{ "image_base64" }`, JPEG/PNG, en fazla 5 MB) ya da kaldırır |
| DELETE | `/api/plants/:id` | Bitkiyi ve bağlı kayıtlarını siler (`CASCADE`) |
| DELETE | `/api/diseases/:id` | (admin) Hastalığı siler; eşleşmeler ve risk uyarıları da silinir, teşhis kayıtları kalır |
| GET / POST / DELETE | `/api/disease-symptoms` | (admin) Hastalık-belirti eşleşmeleri. Gövde `{ "disease_id": 1, "symptom_id": 3 }` |
| GET | `/api/symptom-diagnosis/symptoms` | Belirti listesi |
| POST | `/api/symptom-diagnosis/diagnose` | Gövde `{ "symptom_ids": [1, 3], "user_plant_id": 3 }` → en olası 3 hastalık |
| GET | `/api/symptom-diagnosis/diseases/:id/solution` | Adım adım çözüm |
| POST | `/api/symptom-diagnosis/save` | Gövde `{ "user_plant_id": 3, "disease_id": 1, "confidence": 0.8, "symptom_ids": [1, 3] }` |
| GET | `/api/symptom-diagnosis/plants/:id/history` | Bitkinin teşhis geçmişi (fotoğraflı + belirtili) |
| GET | `/api/risk/plants/:id/forecast` | Bitki için bugün + 3 gün hastalık riski (Hava → Risk orkestrasyonu) |
| GET | `/api/risk/species/:id?temperature_c=20&humidity=85` | Tür için verilen hava değerlerinde risk |

Gateway açılınca tüm kayıtlı şehirlerin havasını bir kez kaydeder, sonra `WEATHER_REFRESH_INTERVAL_MIN` aralığıyla yeniler (boşsa 60 dakika, `0` ise kapalı). Her kayıt risk uyarısı trigger'ını çalıştırır.

Not: Risk eşikleri ve hava uyarı sınırları genel tarım bilgisine dayalı yaklaşık değerlerdir; teşhis sonuçları tahmindir, kesin botanik karar değildir.

## Arayüz (Vue.js)

FloraGuard'ın sunum katmanı. Arayüz servislere doğrudan değil, yalnızca Gateway (`http://localhost:3000/api`) üzerinden ulaşır. Backend'e giden tüm istekler tek dosyadan geçer: `frontend/src/api/client.js`.

### Teknolojiler
| Parça | Kullanılan |
|---|---|
| Çatı | Vue 3 + Vite (JavaScript) |
| Durum yönetimi | Pinia (`stores/auth.js`, `stores/bildirim.js`) |
| Sayfa yönlendirme | Vue Router (giriş ve rol koruması dahil) |
| HTTP | Axios |
| Stil | Düz CSS (`assets/main.css`, `assets/takvim.css`) |
| Çalışma adresi | `http://localhost:5173` |

### Kurulum ve çalıştırma
Gereksinim: Node.js 22.18 ya da üstü. Backend ve servisler açık olmalıdır (kök klasörde `npm run dev` hepsini birlikte başlatır).

```bash
cd frontend
npm install
npm run dev      # geliştirme: http://localhost:5173
npm run build    # üretim derlemesi (dist/)
```

Gateway adresi varsayılan olarak `http://localhost:3000/api`'dir. Değiştirmek için `frontend/.env.example` dosyasını `.env` adıyla kopyalayıp `VITE_API_URL` değerini düzenleyin.

### Klasör yapısı
```
frontend/
├── index.html
├── public/favicon.svg
└── src/
    ├── main.js, App.vue
    ├── assets/        main.css (genel stiller), takvim.css (sulama takvimi)
    ├── api/client.js  Backend'e açılan tek kapı (tüm uç adresleri burada)
    ├── stores/        auth.js (giriş, token, rol), bildirim.js (bildirim zili)
    ├── router/        rotalar, giriş ve rol koruması, 404, sekme başlığı
    ├── layouts/       AppLayout.vue (sol menü + üst çubuk)
    ├── components/    AppIcon, AuthShell, SideNav, TopBar, SulamaFormu
    ├── utils/         format.js (tarih ve metin yardımcıları), foto.js (fotoğraf kontrolü)
    └── views/         Her ekran bir dosya
```

### Roller ve menü
| Rol | Gördüğü ekranlar |
|---|---|
| Misafir | Ana Sayfa (tanıtım), Giriş, Kayıt |
| Kullanıcı | Ana Sayfa, Bitkilerim, Sulama Takvimi, Hava Durumu, Teşhis, Bitki Tanıma, Profil |
| Yönetici | Ana Sayfa, Bitki Türleri, Hastalıklar, Belirtiler, Eşleşmeler, İstatistikler, Profil |

Yetkisiz bir sayfaya girilirse Ana Sayfa'ya, giriş yoksa Giriş sayfasına yönlendirilir (Y-05, güvenlik gereksinimi).

### Ekranlar ve gereksinimler
| Ekran | Yol | 
|---|---|
| Giriş, Kayıt | `/giris`, `/kayit` | 
| Ana Sayfa | `/` | 
| Bitkilerim (kartlar, arama, konum filtresi) | `/bitkilerim` |
| Bitki Ekle (Perenual ile tür arama dahil) | `/bitkilerim/yeni` | 
| Bitki Detay | `/bitkilerim/:id` | 
| Bitki Düzenle, Bitki Sil | `/bitkilerim/:id/duzenle` | 
| Sulama Takvimi | `/sulama-takvimi` | 
| Hava Durumu | `/hava` | 
| Teşhis (belirtiyle ve fotoğrafla) | `/teshis` | 
| Bitki Tanıma | `/bitki-tanima` | 
| Arama (üst çubuk) | `/ara` |
| Bildirim zili | üst çubuk | 
| Profil, şifre değiştirme | `/profil` |
| Yönetici: Bitki Türleri (kontrol bekleyenler dahil) | `/yonetici/turler` |
| Yönetici: Hastalıklar, Belirtiler | `/yonetici/hastaliklar`, `/yonetici/belirtiler` | 
| Yönetici: Eşleşmeler (tür-hastalık, hastalık-belirti) | `/yonetici/eslesmeler` | 
| Yönetici: İstatistikler | `/yonetici/istatistikler` |

### Hata ve yedek davranışları
- Tüm hata mesajları Türkçedir. Oturum süresi dolarsa Giriş sayfasına yönlendirilir ve bilgi mesajı gösterilir.
- Dış servis yanıt vermezse sayfa çökmez, bilgi bandı ve "Tekrar dene" butonu çıkar. Hava servisi kapalıyken normal sulama takvimi gösterilir (H-05). Fotoğraf servisi kapalıyken belirtiyle teşhise geçilebilir (D-07).
- Teşhis ve risk sonuçlarında "tahmindir, kesin karar değildir" notu yer alır.
- Plant.id ya da Perenual API anahtarı yoksa servisler örnek (demo) veriyle çalışır ve arayüz "Bu sonuç örnek (demo) veridir" bandını gösterir.
- Arayüz telefon ve bilgisayar ekranına uyumludur. Dar ekranda sol menü alt menü çubuğuna dönüşür.

