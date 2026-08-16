# Tutorial Upload Enway Sport ke aaPanel

> **Domain:** `enway.keetech.my.id` (satu domain untuk frontend + backend API)  
> **Stack:** Laravel 12 (PHP 8.2) + React 18 (Vite) + MySQL 8.0  
> **Struktur Repo:** `backend/` dan `frontend/` dalam satu repo  
> **Asumsi:** aaPanel sudah terinstall, domain sudah diarahkan ke IP VPS

---

## Gambaran Arsitektur

```
enway.keetech.my.id/          → React SPA (static files)
enway.keetech.my.id/api/*     → Laravel API (PHP-FPM)

Struktur di VPS:
/www/wwwroot/enway.keetech.my.id/
├── public/                   ← Laravel public/ (PHP entry point)
│   └── index.php
├── app/                      ← Laravel app code
├── routes/
├── storage/
├── ...                       ← sisa file Laravel
└── spa/                      ← hasil build React (frontend/dist/)
    ├── index.html
    └── assets/

Nginx routing:
  /api/*   → Laravel (index.php di public/)
  /*       → React SPA (spa/index.html)
```

---

## BAGIAN 1 — Persiapan di aaPanel

### 1.1 Install Software yang Diperlukan

**aaPanel → App Store**, pastikan sudah terinstall:

- ✅ **Nginx** (versi terbaru)
- ✅ **MySQL 8.0**
- ✅ **PHP 8.2** dengan extensions aktif:
  - `pdo_mysql`, `mbstring`, `openssl`, `tokenizer`, `xml`
  - `ctype`, `fileinfo`, `bcmath`, `zip`, `curl`
- ✅ **Composer** (aaPanel → App Store → Tools → Composer)

### 1.2 Buat Database MySQL

1. **aaPanel → Database → Add Database**
2. Isi:
   - **Database Name:** `enway_sport`
   - **Username:** `enway_user`
   - **Password:** *(buat password kuat, simpan)*
3. Klik **Submit**

### 1.3 Buat Website di aaPanel

1. **aaPanel → Website → Add Site**
2. Isi:
   - **Domain:** `enway.keetech.my.id`
   - **Root Directory:** `/www/wwwroot/enway.keetech.my.id`
   - **PHP Version:** 8.2
3. Klik **Submit**

---

## BAGIAN 2 — Upload & Setup Backend (Laravel)

### 2.1 Persiapkan ZIP Backend

Di komputer lokal, ZIP **isi folder `backend/`** (bukan folder `backend/` itu sendiri):

```powershell
cd C:\laragon\www\esm\backend
Compress-Archive -Path * -DestinationPath ..\backend_deploy.zip
```

> Folder `vendor/` boleh tidak diikutkan agar ZIP lebih kecil — akan di-install di server.

### 2.2 Upload dan Extract ke Server

**aaPanel → Files** → navigasi ke `/www/wwwroot/enway.keetech.my.id/`:

1. Hapus file default yang dibuat aaPanel (`index.html`, dll)
2. Upload `backend_deploy.zip`
3. Klik kanan → **Extract** → extract di tempat

Verifikasi hasil struktur:
```
/www/wwwroot/enway.keetech.my.id/
├── app/
├── bootstrap/
├── config/
├── database/
├── public/        ← entry point Laravel
├── resources/
├── routes/
├── storage/
├── artisan
├── composer.json
└── ...
```

> ⚠️ Jika ada nested folder setelah extract (misal `enway.keetech.my.id/backend/app/`):
> ```bash
> mv /www/wwwroot/enway.keetech.my.id/backend/* /www/wwwroot/enway.keetech.my.id/
> rmdir /www/wwwroot/enway.keetech.my.id/backend
> ```

### 2.3 Install Dependencies

**aaPanel → Terminal** (atau SSH):

```bash
cd /www/wwwroot/enway.keetech.my.id

composer install --optimize-autoloader --no-dev

chmod -R 755 storage bootstrap/cache
chown -R www:www storage bootstrap/cache
chown -R www:www /www/wwwroot/enway.keetech.my.id
```

### 2.4 Buat File .env

```bash
cp .env.example .env
nano .env
```

Isi dengan konfigurasi production:

```env
APP_NAME="Enway Sport"
APP_ENV=production
APP_KEY=
APP_DEBUG=false
APP_URL=https://enway.keetech.my.id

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

### 2.5 Generate Key, Migrate, Optimize

```bash
cd /www/wwwroot/enway.keetech.my.id

php artisan key:generate
php artisan migrate --force
php artisan db:seed --force

php artisan config:cache
php artisan route:cache
php artisan view:cache
```

---

## BAGIAN 3 — Build & Upload Frontend (React)

### 3.1 Buat File .env.production

Di komputer lokal, buat file `frontend\.env.production`:

```env
VITE_API_URL=https://enway.keetech.my.id/api
```

### 3.2 Build Frontend

```powershell
cd C:\laragon\www\esm\frontend
npm install
npm run build
```

Hasil build ada di `frontend\dist\`.

### 3.3 ZIP Hasil Build

```powershell
# ZIP isi dist/ (bukan folder dist/ itu sendiri)
cd C:\laragon\www\esm\frontend
Compress-Archive -Path dist\* -DestinationPath ..\frontend_dist.zip
```

### 3.4 Upload ke Subfolder `spa/`

Di **aaPanel → Files**:
1. Navigasi ke `/www/wwwroot/enway.keetech.my.id/`
2. Buat folder baru bernama `spa`
3. Masuk ke folder `spa/`
4. Upload `frontend_dist.zip`
5. Extract di tempat

Struktur akhir:
```
/www/wwwroot/enway.keetech.my.id/
├── app/
├── public/
├── ...                ← file-file Laravel
└── spa/               ← hasil build React
    ├── index.html
    └── assets/
        ├── react-vendor-[hash].js
        ├── index-[hash].js
        └── index-[hash].css
```

---

## BAGIAN 4 — Konfigurasi Nginx

Ini bagian paling penting — satu Nginx site yang routing-nya dibagi dua:  
`/api/*` ke Laravel, semua selain itu ke React SPA.

**aaPanel → Website → enway.keetech.my.id → Config → Nginx Config**, ganti seluruh isi dengan:

```nginx
server {
    listen 80;
    server_name enway.keetech.my.id;

    # Root diarahkan ke folder public Laravel
    root /www/wwwroot/enway.keetech.my.id/public;
    index index.php index.html;

    add_header X-Frame-Options "SAMEORIGIN";
    add_header X-Content-Type-Options "nosniff";
    charset utf-8;

    # Gzip
    gzip on;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml text/javascript;

    # ── Backend: semua request /api/* diteruskan ke Laravel ──────────────
    location /api {
        try_files $uri $uri/ /index.php?$query_string;
    }

    location ~ \.php$ {
        fastcgi_pass unix:/tmp/php-cgi-82.sock;
        fastcgi_param SCRIPT_FILENAME $realpath_root$fastcgi_script_name;
        include fastcgi_params;
        fastcgi_hide_header X-Powered-By;
    }

    # ── Frontend: semua request selain /api diarahkan ke React SPA ───────
    location / {
        root /www/wwwroot/enway.keetech.my.id/spa;
        index index.html;
        try_files $uri $uri/ /index.html;
    }

    # Cache agresif untuk static assets React (nama file sudah pakai hash)
    location ~* ^/assets/.*\.(js|css|woff|woff2|ttf|eot|svg|png|jpg|ico)$ {
        root /www/wwwroot/enway.keetech.my.id/spa;
        expires 1y;
        add_header Cache-Control "public, immutable";
        access_log off;
    }

    location = /favicon.ico { access_log off; log_not_found off; }
    location = /robots.txt  { access_log off; log_not_found off; }

    location ~ /\.(?!well-known).* {
        deny all;
    }
}
```

Klik **Save**, lalu **Restart Nginx**.

---

## BAGIAN 5 — Setup CORS di Backend

Edit `/www/wwwroot/enway.keetech.my.id/config/cors.php`:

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

Reload config:
```bash
php artisan config:clear
php artisan config:cache
```

---

## BAGIAN 6 — Setup SSL (HTTPS)

1. **aaPanel → Website → enway.keetech.my.id → SSL**
2. Pilih tab **Let's Encrypt**
3. Centang `enway.keetech.my.id`
4. Klik **Apply** — tunggu proses selesai
5. Aktifkan **Force HTTPS**

---

## BAGIAN 7 — Verifikasi

### Test Backend API

```bash
curl https://enway.keetech.my.id/api/auth/login \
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

Harusnya muncul halaman login Enway Sport. Coba akses route lain (misal `/dashboard`) dan refresh — tidak boleh 404.

---

## BAGIAN 8 — Update Deployment (Selanjutnya)

### Update Backend

```powershell
cd C:\laragon\www\esm\backend
Compress-Archive -Path * -DestinationPath ..\backend_deploy.zip
```

Upload ke `/www/wwwroot/enway.keetech.my.id/`, extract (replace file yang ada), lalu:

```bash
cd /www/wwwroot/enway.keetech.my.id

composer install --optimize-autoloader --no-dev
php artisan migrate --force
php artisan optimize:clear
php artisan optimize
```

### Update Frontend

```powershell
cd C:\laragon\www\esm\frontend
npm run build
Compress-Archive -Path dist\* -DestinationPath ..\frontend_dist.zip
```

Upload ke `/www/wwwroot/enway.keetech.my.id/spa/` — hapus isi folder `spa/` dulu, baru extract yang baru.

---

## Ringkasan

| Item | Nilai |
|------|-------|
| URL Aplikasi | `https://enway.keetech.my.id` |
| URL API | `https://enway.keetech.my.id/api` |
| Admin Login | `admin@enwaysport.com` / `password` |
| DB Name | `enway_sport` |
| DB User | `enway_user` |
| Dir Backend (VPS) | `/www/wwwroot/enway.keetech.my.id/` |
| Dir Frontend (VPS) | `/www/wwwroot/enway.keetech.my.id/spa/` |
| Source Backend (lokal) | `C:\laragon\www\esm\backend\` |
| Source Frontend (lokal) | `C:\laragon\www\esm\frontend\` |

> ⚠️ **Ganti password admin default setelah deploy pertama!**

---

## Troubleshooting

### Laravel 500 Error

```bash
tail -100 /www/wwwroot/enway.keetech.my.id/storage/logs/laravel.log

chmod -R 775 storage bootstrap/cache
chown -R www:www /www/wwwroot/enway.keetech.my.id
```

### /api Route Malah Masuk ke React (404)

Pastikan block `location /api` di Nginx ada **di atas** block `location /`. Urutan penting di Nginx — blok yang lebih spesifik harus lebih dulu.

### React SPA — 404 saat Refresh

Pastikan block `location /` di Nginx menggunakan:
```nginx
try_files $uri $uri/ /index.html;
```

### CORS Error di Browser

```bash
# Pastikan cors.php dan .env sudah benar
php artisan config:clear
php artisan config:cache
```

### Nested Folder setelah Extract ZIP

```bash
mv /www/wwwroot/enway.keetech.my.id/backend/* /www/wwwroot/enway.keetech.my.id/
rmdir /www/wwwroot/enway.keetech.my.id/backend
```

### PHP CLI Bukan Versi 8.2

```bash
# Cek versi
php -v

# Jika bukan 8.2, panggil eksplisit
/www/server/php/82/bin/php /usr/bin/composer install --optimize-autoloader --no-dev
/www/server/php/82/bin/php artisan migrate --force
```
