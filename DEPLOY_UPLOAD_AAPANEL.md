# Tutorial Upload Enway Sport ke aaPanel

> **Domain:** `enway.keetech.my.id` (frontend) dan `api-enway.keetech.my.id` (backend API)  
> **Stack:** Laravel 12 (PHP 8.2) + React 18 (Vite) + MySQL 8.0  
> **Struktur Repo:** `backend/` dan `frontend/` dalam satu repo  
> **Asumsi:** aaPanel sudah terinstall, domain/subdomain sudah diarahkan ke VPS

---

## Gambaran Arsitektur

```
Repo Lokal
├── backend/    → upload ke /www/wwwroot/api-enway.keetech.my.id/
└── frontend/   → build dulu, lalu upload dist/ ke /www/wwwroot/enway.keetech.my.id/

Akses publik:
  https://enway.keetech.my.id         ← React SPA
  https://api-enway.keetech.my.id     ← Laravel API
```

---

## BAGIAN 1 — Persiapan di aaPanel

### 1.1 Install Software yang Diperlukan

Masuk ke **aaPanel → App Store**, pastikan sudah terinstall:

- ✅ **Nginx** (versi terbaru)
- ✅ **MySQL 8.0**
- ✅ **PHP 8.2** dengan extensions berikut aktif:
  - `pdo_mysql`, `mbstring`, `openssl`, `tokenizer`, `xml`
  - `ctype`, `fileinfo`, `bcmath`, `zip`, `curl`
- ✅ **Composer** (aaPanel → App Store → Tools → Composer)

### 1.2 Buat Database MySQL

1. **aaPanel → Database → Add Database**
2. Isi:
   - **Database Name:** `enway_sport`
   - **Username:** `enway_user`
   - **Password:** *(buat password kuat, simpan baik-baik)*
3. Klik **Submit**

### 1.3 Buat Dua Website di aaPanel

#### Website 1 — Backend API

1. **aaPanel → Website → Add Site**
2. Isi:
   - **Domain:** `api-enway.keetech.my.id`
   - **Root Directory:** `/www/wwwroot/api-enway.keetech.my.id`
   - **PHP Version:** 8.2
3. Klik **Submit**

#### Website 2 — Frontend

1. **aaPanel → Website → Add Site**
2. Isi:
   - **Domain:** `enway.keetech.my.id`
   - **Root Directory:** `/www/wwwroot/enway.keetech.my.id`
   - **PHP Version:** Tidak perlu (pilih **Pure Static** atau PHP Static)
3. Klik **Submit**

---

## BAGIAN 2 — Upload & Setup Backend (Laravel)

### 2.1 Persiapkan File di Komputer Lokal

Buat ZIP dari **isi folder `backend/`** (bukan folder `backend/` itu sendiri, tapi isinya):

```powershell
# Masuk ke folder backend
cd C:\laragon\www\esm\backend

# Buat ZIP isi backend/ ke root repo
# Catatan: vendor/ boleh diikutkan, tapi akan lebih kecil jika tidak
Compress-Archive -Path * -DestinationPath ..\backend_deploy.zip
```

> **Tips:** Jika `vendor/` sudah ada dan ingin kamu ikutkan agar tidak perlu install di server, boleh saja. Tapi ukuran ZIP akan besar (~50–100 MB). Lebih direkomendasikan **tidak** ikutkan `vendor/` lalu install di server.

### 2.2 Upload ke Server

**Via aaPanel File Manager:**
1. **aaPanel → Files** → navigasi ke `/www/wwwroot/api-enway.keetech.my.id/`
2. Hapus file default yang ada (`index.html`, dll)
3. Klik **Upload** → pilih `backend_deploy.zip`
4. Setelah upload selesai, klik kanan file ZIP → **Extract**
5. Extract langsung di `/www/wwwroot/api-enway.keetech.my.id/`

**Verifikasi struktur setelah extract:**
```
/www/wwwroot/api-enway.keetech.my.id/
├── app/
├── bootstrap/
├── config/
├── database/
├── public/          ← webroot Nginx diarahkan ke sini
├── resources/
├── routes/
├── storage/
├── artisan
├── composer.json
└── ...
```

> ⚠️ **Jika ada nested folder** (misal `api-enway.keetech.my.id/backend/app/`), jalankan di terminal VPS:
> ```bash
> mv /www/wwwroot/api-enway.keetech.my.id/backend/* /www/wwwroot/api-enway.keetech.my.id/
> rmdir /www/wwwroot/api-enway.keetech.my.id/backend
> ```

### 2.3 Install Dependencies via Terminal

Buka **aaPanel → Terminal** (atau SSH ke VPS):

```bash
cd /www/wwwroot/api-enway.keetech.my.id

# Install Composer dependencies (tanpa dev packages)
composer install --optimize-autoloader --no-dev

# Set permission yang benar
chmod -R 755 storage bootstrap/cache
chown -R www:www storage bootstrap/cache
chown -R www:www /www/wwwroot/api-enway.keetech.my.id
```

### 2.4 Buat File .env

```bash
cp .env.example .env
nano .env
```

Ganti seluruh isinya dengan konfigurasi production berikut:

```env
APP_NAME="Enway Sport"
APP_ENV=production
APP_KEY=
APP_DEBUG=false
APP_URL=https://api-enway.keetech.my.id

APP_LOCALE=id
APP_FALLBACK_LOCALE=id

LOG_CHANNEL=stack
LOG_LEVEL=error

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=enway_sport
DB_USERNAME=enway_user
DB_PASSWORD=PASSWORD_DATABASE_KAMU

SESSION_DRIVER=file
SESSION_LIFETIME=120

CACHE_STORE=file
QUEUE_CONNECTION=sync

FILESYSTEM_DISK=local

SANCTUM_STATEFUL_DOMAINS=enway.keetech.my.id
FRONTEND_URL=https://enway.keetech.my.id
```

Simpan dengan `Ctrl+X` → `Y` → `Enter`.

### 2.5 Generate Key, Migrate, dan Optimize

```bash
cd /www/wwwroot/api-enway.keetech.my.id

# Generate app key (wajib, jika tidak app akan error)
php artisan key:generate

# Buat tabel database
php artisan migrate --force

# Isi data awal (admin user, dll)
php artisan db:seed --force

# Cache config, route, dan view untuk performa production
php artisan config:cache
php artisan route:cache
php artisan view:cache
```

### 2.6 Konfigurasi Nginx untuk Backend

Di **aaPanel → Website → api-enway.keetech.my.id → Config → Nginx Config**, ganti isi dengan:

```nginx
server {
    listen 80;
    server_name api-enway.keetech.my.id;

    root /www/wwwroot/api-enway.keetech.my.id/public;
    index index.php;

    add_header X-Frame-Options "SAMEORIGIN";
    add_header X-Content-Type-Options "nosniff";

    charset utf-8;

    location / {
        try_files $uri $uri/ /index.php?$query_string;
    }

    location = /favicon.ico { access_log off; log_not_found off; }
    location = /robots.txt  { access_log off; log_not_found off; }

    error_page 404 /index.php;

    location ~ \.php$ {
        fastcgi_pass unix:/tmp/php-cgi-82.sock;
        fastcgi_param SCRIPT_FILENAME $realpath_root$fastcgi_script_name;
        include fastcgi_params;
        fastcgi_hide_header X-Powered-By;
    }

    location ~ /\.(?!well-known).* {
        deny all;
    }
}
```

Klik **Save**.

### 2.7 Setup CORS

Edit file `/www/wwwroot/api-enway.keetech.my.id/config/cors.php`:

```php
return [
    'paths'                => ['api/*'],
    'allowed_methods'      => ['*'],
    'allowed_origins'      => ['https://enway.keetech.my.id'],
    'allowed_headers'      => ['*'],
    'exposed_headers'      => [],
    'max_age'              => 0,
    'supports_credentials' => false,
];
```

Kemudian reload config:
```bash
php artisan config:clear
php artisan config:cache
```

---

## BAGIAN 3 — Build & Upload Frontend (React)

### 3.1 Buat File .env.production

Di komputer lokal, buat file `.env.production` di dalam folder `frontend/`:

```powershell
# Masuk ke folder frontend
cd C:\laragon\www\esm\frontend
```

Buat file `frontend\.env.production` dengan isi:

```env
VITE_API_URL=https://api-enway.keetech.my.id/api
```

### 3.2 Build Frontend

```powershell
# Masih di C:\laragon\www\esm\frontend
npm install
npm run build
```

Setelah selesai, hasil build ada di folder `frontend\dist\`.

### 3.3 ZIP Hasil Build

Yang di-ZIP adalah **isi `frontend\dist\`**, bukan folder `frontend\` keseluruhannya:

```powershell
# Masih di C:\laragon\www\esm\frontend
Compress-Archive -Path dist\* -DestinationPath ..\frontend_dist.zip
```

### 3.4 Upload ke Server

**Via aaPanel File Manager:**
1. **aaPanel → Files** → navigasi ke `/www/wwwroot/enway.keetech.my.id/`
2. Hapus file default
3. Upload `frontend_dist.zip`
4. Extract di tempat

Struktur akhir yang benar:
```
/www/wwwroot/enway.keetech.my.id/
├── index.html
├── assets/
│   ├── react-vendor-[hash].js
│   ├── query-vendor-[hash].js
│   ├── index-[hash].js
│   └── index-[hash].css
└── vite.svg
```

### 3.5 Konfigurasi Nginx untuk Frontend SPA

Di **aaPanel → Website → enway.keetech.my.id → Config → Nginx Config**:

```nginx
server {
    listen 80;
    server_name enway.keetech.my.id;

    root /www/wwwroot/enway.keetech.my.id;
    index index.html;

    # Gzip compression
    gzip on;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml text/javascript;

    # Cache agresif untuk static assets (file Vite sudah pakai hash di nama)
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    # SPA routing — semua request diarahkan ke index.html
    location / {
        try_files $uri $uri/ /index.html;
    }

    add_header X-Frame-Options "SAMEORIGIN";
    add_header X-Content-Type-Options "nosniff";
}
```

Klik **Save**, lalu **Restart Nginx**.

---

## BAGIAN 4 — Setup SSL (HTTPS)

### Aktifkan SSL di Kedua Website

1. **aaPanel → Website → enway.keetech.my.id → SSL**
2. Pilih tab **Let's Encrypt**
3. Centang domain `enway.keetech.my.id`
4. Klik **Apply** — tunggu proses verifikasi

Ulangi langkah yang sama untuk `api-enway.keetech.my.id`.

> ✅ Aktifkan **Force HTTPS** setelah SSL berhasil.

---

## BAGIAN 5 — Verifikasi

### Test Backend API

Buka browser atau gunakan terminal:

```bash
curl https://api-enway.keetech.my.id/api/auth/login \
  -X POST \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@enwaysport.com","password":"password"}'
```

Response yang diharapkan:
```json
{
  "success": true,
  "message": "Login berhasil.",
  "data": { "user": {...}, "token": "..." }
}
```

### Test Frontend

Buka browser → `https://enway.keetech.my.id`

Harusnya muncul halaman login Enway Sport. Coba login dengan akun admin.

---

## BAGIAN 6 — Update Deployment (Selanjutnya)

### Update Backend

```powershell
# Di komputer lokal, ZIP ulang isi backend/
cd C:\laragon\www\esm\backend
Compress-Archive -Path * -DestinationPath ..\backend_deploy.zip
```

Upload ZIP ke server, extract, lalu jalankan di terminal VPS:

```bash
cd /www/wwwroot/api-enway.keetech.my.id

# Jika ada perubahan dependency
composer install --optimize-autoloader --no-dev

# Jika ada migration baru
php artisan migrate --force

# Rebuild cache
php artisan optimize:clear
php artisan optimize
```

### Update Frontend

```powershell
# Di komputer lokal
cd C:\laragon\www\esm\frontend
npm run build

# ZIP dan upload ulang
Compress-Archive -Path dist\* -DestinationPath ..\frontend_dist.zip
```

Upload ke `/www/wwwroot/enway.keetech.my.id/` — hapus file lama dulu, baru extract yang baru.

---

## Ringkasan

| Item | Nilai |
|------|-------|
| Frontend URL | `https://enway.keetech.my.id` |
| Backend API URL | `https://api-enway.keetech.my.id/api` |
| Admin Login | `admin@enwaysport.com` / `password` |
| DB Name | `enway_sport` |
| DB User | `enway_user` |
| Backend Dir (VPS) | `/www/wwwroot/api-enway.keetech.my.id/` |
| Frontend Dir (VPS) | `/www/wwwroot/enway.keetech.my.id/` |
| Source Backend (lokal) | `C:\laragon\www\esm\backend\` |
| Source Frontend (lokal) | `C:\laragon\www\esm\frontend\` |

> ⚠️ **Ganti password admin default setelah deploy pertama!**

---

## Troubleshooting

### Laravel 500 / Halaman Kosong

```bash
# Cek log error
tail -100 /www/wwwroot/api-enway.keetech.my.id/storage/logs/laravel.log

# Fix permission
chmod -R 775 storage bootstrap/cache
chown -R www:www /www/wwwroot/api-enway.keetech.my.id
```

### CORS Error di Browser

- Pastikan `FRONTEND_URL` di `.env` = `https://enway.keetech.my.id`
- Pastikan `config/cors.php` → `allowed_origins` = `['https://enway.keetech.my.id']`
- Jalankan: `php artisan config:clear && php artisan config:cache`

### React SPA — 404 saat Refresh atau Akses Direct URL

Pastikan Nginx config frontend sudah ada baris:
```nginx
try_files $uri $uri/ /index.html;
```
Kemudian: `nginx -t && systemctl reload nginx`

### Nested Folder setelah Extract ZIP

Jika hasil extract punya folder extra (misal `api-enway.keetech.my.id/backend/`):
```bash
mv /www/wwwroot/api-enway.keetech.my.id/backend/* /www/wwwroot/api-enway.keetech.my.id/
rmdir /www/wwwroot/api-enway.keetech.my.id/backend
```

### PHP Version Error (Composer)

Pastikan PHP CLI yang aktif adalah 8.2:
```bash
php -v
# Jika bukan 8.2, ganti dengan:
/www/server/php/82/bin/php -v

# Jalankan composer dengan PHP 8.2 secara eksplisit:
/www/server/php/82/bin/php /usr/bin/composer install --optimize-autoloader --no-dev
```
