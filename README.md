## Backend Kurulumu ve Çalıştırma

### 1. Gereksinimler
* **Node.js** (v22+ / v26 önerilir)
* **PostgreSQL** (varsayılan port: `5432`)

### 2. Veritabanı Hazırlığı
1. PostgreSQL üzerinde `floraguard` adında bir veritabanı oluşturun.
2. `database/tablolar.sql` dosyasını çalıştırarak tabloları oluşturun.

### 3. Bağımlılıkların Kurulması
`backend` dizinine geçip paketleri yükleyin:

```bash
cd backend
npm install

*(Not: `npm install` doğrudan `backend/package.json` içindeki `dependencies` ve `devDependencies` alanlarını okuyarak `express`, `pg`, `dotenv`, `bcryptjs`, `jsonwebtoken`, `cors` ve `nodemon` paketlerinin tamamını tek seferde kurar.)*

Backend klasöründeki .env.example dosyasının bir kopyasını oluşturup adını .env yapın ve kendi PostgreSQL şifreniz ile JWT_SECRET değerinizi girin.

## Veritabanı (PostgreSQL 17)

15 tablolu, 3NF'e uygun ilişkisel şema. Tüm SQL dosyaları `database/` klasöründedir.

### Kurulum sırası
Boş bir `floraguard` veritabanında, pgAdmin Query Tool ile sırayla çalıştırın:

| Sıra | Dosya | İçerik |
|---|---|---|
| 1 | `tablolar.sql` | 15 tablo, anahtarlar, kısıtlar (içinde DROP var, sadece boş veritabanında çalıştırın) |
| 2 | `seed.sql` | 50 tür, 14 hastalık, tür-hastalık ilişkileri, test kullanıcıları, bitkiler, sulama kayıtları, hava verisi |
| 3 | `views.sql` | 5 view (maskeli kullanıcı görünümü dahil) |
| 4 | `functions.sql` | 4 kullanıcı tanımlı fonksiyon |
| 5 | `procedures.sql` | 3 stored procedure |
| 6 | `triggers.sql` | 2 trigger |
| 7 | `indexes.sql` | Performans index'leri |
| 8 | `roles.sql` | Roller ve yetkiler (yetkilendirme + maskeleme) |
| 9 | `seed_ek.sql` | Teşhis, bitki tanıma ve risk uyarısı örnek verisi |
| 10 | `seed_ek2.sql` | Toprak tipleri, hatırlatmalar, hastalık İngilizce adları, belirtiler, API anahtarları |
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
| `diagnoses` | Fotoğrafla hastalık teşhisi kayıtları |
| `weather_snapshots` | Hava durumu kayıtları |
| `risk_alerts` | Hava x hastalık risk uyarıları |
| `reminders` | Sulama ve hava durumuna göre sulama hatırlatmaları |
| `api_keys` | Public API anahtarları (yalnızca SHA-256 özeti saklanır) |

### Programlanabilir nesneler
- **View'lar:** `v_users_masked`, `v_user_plants_detail`, `v_watering_summary`, `v_latest_weather`, `v_species_diseases`
- **Fonksiyonlar:** `fn_next_watering_date`, `fn_disease_risk`, `fn_plants_needing_water`, `fn_validate_api_key`
- **Prosedürler:** `sp_add_user_plant`, `sp_log_watering`, `sp_generate_risk_alerts`
- **Trigger'lar:** `trg_watering_logs_after_insert` (sulama kaydı bitkinin son sulama zamanını günceller), `trg_weather_snapshots_after_insert` (yeni hava kaydı risk uyarısı ve hava durumuna göre sulama hatırlatması üretir)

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

Rollerde parola yoktur (NOLOGIN). Bağlantı bilgileri `.env` dosyasında tutulur ve repoya eklenmez.

### Silme kuralları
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