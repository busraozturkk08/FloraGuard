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