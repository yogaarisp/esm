# Tutorial Deploy Enway Sport ke aaPanel

> **Setup:** Backend Laravel + Frontend React (SPA) + MySQL di aaPanel  
> **Subdomain:** Dikelola via Cloudflare Tunnel  
> **Struktur Repo:** Satu repo dengan dua subfolder — `backend/` dan `frontend/`  
> **Asumsi:** aaPanel sudah terinstall di VPS

---

## Gambaran Arsitektur

```
Repo Lokal
├── backend/    ← Laravel
└── frontend/   ← React (Vite)

                        ↓ deploy

Internet
  │
  ▼
Cloudflare Tunnel
  │
  ├── api.enwaysport.com  →  Nginx → PHP-FPM → Laravel
  └── app.enwaysport.com  →  Nginx → React SPA (static files)

aaPanel VPS
  ├── /www/wwwroot/api.enwaysport.com/   ← isi dari folder backend/
  ├── /www/wwwroot/app.enwaysport.com/   ← isi dari frontend/dist/
  └── MySQL: database enway_sport
```

---

## BAGIAN 1 — Persiapan di aaPanel

### 1.1 Install Software yang Diperlukan

Masuk ke **aaPanel → App Store**, install:

- ✅ **Nginx** (versi terbaru)
- ✅ **MySQL 8.0**
- ✅ **PHP 8.2** (dengan extensions: `pdo_mysql`, `mbstring`, `openssl`, `tokenizer`, `xml`, `ctype`, `fileinfo`, `bcmath`, `zip`)
- ✅ **phpMyAdmin** (opsional, untuk manage DB)

### 1.2 Buat Database

1. Buka **aaPanel → Database**
2. Klik **Add Database**
3. Isi:
   - **Database Name:** `enway_sport`
   - **Username:** `enway_user`
   - **Password:** *(buat password kuat, catat)*
4. Klik **Submit**

---

## BAGIAN 2 — Upload & Setup Backend (Laravel)

### 2.1 Buat Website untuk Backend

1. **aaPanel → Website → Add Site**
2. Isi:
   - **Domain:** `api.enwaysport.com`
   - **Root Directory:** `/www/wwwroot/api.enwaysport.com`
   - **PHP Version:** 8.2
   - **Database:** Pilih `enway_sport`
3. Klik **Submit**

### 2.2 Persiapkan ZIP Backend di Komputer Lokal

Yang di-ZIP adalah **isi dari folder `backend/`**, bukan seluruh root repo.

**Windows PowerShell:**
```powershell
# Masuk ke folder backend (subfolder repo)
cd C:\laragon\www\esm\backend

# Buat ZIP dari semua isi backend/
# (vendor/ sengaja tidak diikutkan, akan di-install di server)
Compress-Archive -Path * -DestinationPath ..\backend_deploy.zip
```

> **Tips:** Jika `vendor/` sudah ada, hapus dulu dari ZIP setelah dibuat, atau exclude manual. Cara paling mudah: upload via **FileZilla FTP** langsung dari folder `backend/`, skip folder `vendor/`.

### 2.3 Upload & Extract ke Server

**Di aaPanel File Manager:**
1. Buka **Files** → navigasi ke `/www/wwwroot/api.enwaysport.com/`
2. Hapus file default yang dibuat aaPanel (`index.html`, dll)
3. Upload `backend_deploy.zip`
4. Extract di tempat
5. Pastikan hasilnya adalah **isi dari `backend/`** langsung, bukan nested folder:

   ```
   /www/wwwroot/api.enwaysport.com/
   ├── app/
   ├── bootstrap/
   ├── config/
   ├── database/
   ├── public/          ← ini yang jadi webroot Nginx
   ├── resources/
   ├── routes/
   ├── storage/
   ├── artisan
   ├── composer.json
   └── ...
   ```

   > ⚠️ Jika setelah extract ada folder extra (misal `/api.enwaysport.com/backend/app/`), pindahkan isinya satu level ke atas.

### 2.4 Install Composer Dependencies

Buka **aaPanel → Terminal** (atau SSH ke VPS):

```bash
cd /www/wwwroot/api.enwaysport.com

# Install dependencies
composer install --optimize-autoloader --no-dev

# Set permissions
chmod -R 755 storage bootstrap/cache
chown -R www:www storage bootstrap/cache
```

### 2.5 Buat File .env

```bash
cp .env.example .env
nano .env
```

Isi `.env` dengan konfigurasi production:

```env
APP_NAME="Enway Sport"
APP_ENV=production
APP_KEY=
APP_DEBUG=false
APP_URL=https://api.enwaysport.com

APP_LOCALE=id
APP_FALLBACK_LOCALE=id

LOG_CHANNEL=stack
LOG_LEVEL=error

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=enway_sport
DB_USERNAME=enway_user
DB_PASSWORD=PASSWORD_KAMU_DISINI

SESSION_DRIVER=file
SESSION_LIFETIME=120

CACHE_STORE=file
QUEUE_CONNECTION=sync

FILESYSTEM_DISK=local

SANCTUM_STATEFUL_DOMAINS=app.enwaysport.com
FRONTEND_URL=https://app.enwaysport.com
```

### 2.6 Generate Key & Migrate

```bash
cd /www/wwwroot/api.enwaysport.com

# Generate app key
php artisan key:generate

# Jalankan migration
php artisan migrate --force

# Seed data awal (admin + demo data)
php artisan db:seed --force

# Optimize
php artisan config:cache
php artisan route:cache
php artisan view:cache
```

### 2.7 Konfigurasi Nginx untuk Backend

Di **aaPanel → Website → api.enwaysport.com → Config → Nginx Config**, ganti isi dengan:

```nginx
server {
    listen 80;
    server_name api.enwaysport.com;

    root /www/wwwroot/api.enwaysport.com/public;
    index index.php;

    # Security headers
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

---

## BAGIAN 3 — Build & Upload Frontend (React)

### 3.1 Build di Komputer Lokal

Masuk ke **subfolder `frontend/`** (bukan root repo):

```powershell
cd C:\laragon\www\esm\frontend
```

Buat file `.env.production` di dalam `frontend/`:

```env
VITE_API_URL=https://api.enwaysport.com/api
```

Kemudian build:

```powershell
npm run build
```

Hasil build ada di **`frontend/dist/`**.

### 3.2 Buat Website untuk Frontend

1. **aaPanel → Website → Add Site**
2. Isi:
   - **Domain:** `app.enwaysport.com`
   - **Root Directory:** `/www/wwwroot/app.enwaysport.com`
   - **PHP Version:** Tidak perlu PHP (pilih **Pure Static**)
3. Klik **Submit**

### 3.3 ZIP dan Upload Hasil Build

Yang di-ZIP adalah **isi dari `frontend/dist/`**, bukan seluruh folder `frontend/`.

```powershell
# Masih di dalam folder frontend/
cd C:\laragon\www\esm\frontend

# ZIP isi dist/
Compress-Archive -Path dist\* -DestinationPath ..\frontend_dist.zip
```

Di **aaPanel File Manager:**
1. Navigasi ke `/www/wwwroot/app.enwaysport.com/`
2. Hapus file default
3. Upload `frontend_dist.zip`
4. Extract di tempat

Struktur akhirnya:
```
/www/wwwroot/app.enwaysport.com/
├── index.html
├── assets/
│   ├── index-[hash].js
│   └── index-[hash].css
└── vite.svg
```

### 3.4 Konfigurasi Nginx untuk Frontend SPA

Di **aaPanel → Website → app.enwaysport.com → Config → Nginx Config**:

```nginx
server {
    listen 80;
    server_name app.enwaysport.com;

    root /www/wwwroot/app.enwaysport.com;
    index index.html;

    # Gzip
    gzip on;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml text/javascript;

    # Cache static assets
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    # SPA — semua route diarahkan ke index.html
    location / {
        try_files $uri $uri/ /index.html;
    }

    # Security
    add_header X-Frame-Options "SAMEORIGIN";
    add_header X-Content-Type-Options "nosniff";
}
```

Klik **Save**, lalu **Restart Nginx**.

---

## BAGIAN 4 — Setup CORS di Backend

Edit file `/www/wwwroot/api.enwaysport.com/config/cors.php`:

```php
return [
    'paths'                => ['api/*'],
    'allowed_methods'      => ['*'],
    'allowed_origins'      => ['https://app.enwaysport.com'],
    'allowed_headers'      => ['*'],
    'exposed_headers'      => [],
    'max_age'              => 0,
    'supports_credentials' => false,
];
```

Juga pastikan `.env` sudah ada:
```env
SANCTUM_STATEFUL_DOMAINS=app.enwaysport.com
FRONTEND_URL=https://app.enwaysport.com
```

Kemudian clear cache:
```bash
php artisan config:clear
php artisan config:cache
```

---

## BAGIAN 5 — Cloudflare Tunnel

### 5.1 Install cloudflared di VPS

```bash
wget https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64.deb
dpkg -i cloudflared-linux-amd64.deb

cloudflared --version
```

### 5.2 Login ke Cloudflare

```bash
cloudflared tunnel login
```
Ikuti link yang muncul → login di browser → pilih domain kamu.

### 5.3 Buat Tunnel

```bash
cloudflared tunnel create enway-sport

# Catat Tunnel ID yang muncul, contoh:
# Created tunnel enway-sport with id abc123-xxxx
```

### 5.4 Buat Config File

```bash
nano /root/.cloudflared/config.yml
```

Isi:
```yaml
tunnel: abc123-xxxx          # ganti dengan Tunnel ID kamu
credentials-file: /root/.cloudflared/abc123-xxxx.json

ingress:
  # Frontend React
  - hostname: app.enwaysport.com
    service: http://localhost:80

  # Backend Laravel API
  - hostname: api.enwaysport.com
    service: http://localhost:80

  # Catch-all (wajib ada)
  - service: http_status:404
```

> Kedua subdomain mengarah ke port 80 karena Nginx yang membedakan berdasarkan `server_name`.

### 5.5 Buat DNS Record di Cloudflare

```bash
cloudflared tunnel route dns enway-sport app.enwaysport.com
cloudflared tunnel route dns enway-sport api.enwaysport.com
```

Atau manual di **Cloudflare Dashboard → DNS**:
- **CNAME:** `app` → `abc123-xxxx.cfargotunnel.com`
- **CNAME:** `api` → `abc123-xxxx.cfargotunnel.com`

### 5.6 Jalankan Tunnel sebagai Service

```bash
cloudflared service install

systemctl start cloudflared
systemctl enable cloudflared

systemctl status cloudflared
```

---

## BAGIAN 6 — Verifikasi

### Test Backend API
```bash
curl https://api.enwaysport.com/api/auth/login \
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
Buka browser → `https://app.enwaysport.com`

Harusnya muncul halaman login Enway Sport.

---

## BAGIAN 7 — Update Deployment (Selanjutnya)

Setiap kali ada update kode:

### Update Backend

Di komputer lokal, ZIP ulang **isi `backend/`** (tanpa `vendor/`), lalu upload ke server dan replace file yang berubah. Atau jika menggunakan Git:

```bash
# Di VPS
cd /www/wwwroot/api.enwaysport.com

git pull origin main

# Update dependencies jika composer.json berubah
composer install --optimize-autoloader --no-dev

# Jalankan migration baru jika ada
php artisan migrate --force

# Clear dan rebuild cache
php artisan optimize:clear
php artisan optimize
```

> ⚠️ Jika pakai `git pull` langsung di VPS, pastikan repo di-clone dari subfolder `backend/`, bukan root repo.

### Update Frontend

```powershell
# Di komputer lokal, masuk ke subfolder frontend/
cd C:\laragon\www\esm\frontend

npm run build

# ZIP isi dist/ dan upload ke /www/wwwroot/app.enwaysport.com/
# Hapus file lama dulu, extract yang baru
Compress-Archive -Path dist\* -DestinationPath ..\frontend_dist.zip
```

---

## Ringkasan Akun & URL

| Item | Nilai |
|------|-------|
| Frontend URL | `https://app.enwaysport.com` |
| Backend API URL | `https://api.enwaysport.com/api` |
| Admin Login | `admin@enwaysport.com` / `password` |
| DB Name | `enway_sport` |
| DB User | `enway_user` |
| Backend Dir (VPS) | `/www/wwwroot/api.enwaysport.com` |
| Frontend Dir (VPS) | `/www/wwwroot/app.enwaysport.com` |
| Source Backend (lokal) | `C:\laragon\www\esm\backend\` |
| Source Frontend (lokal) | `C:\laragon\www\esm\frontend\` |

> ⚠️ **Ganti password admin default setelah deploy!**

---

## Troubleshooting

### Laravel 500 Error
```bash
# Cek log
tail -100 /www/wwwroot/api.enwaysport.com/storage/logs/laravel.log

# Pastikan permission benar
chmod -R 775 storage bootstrap/cache
chown -R www:www /www/wwwroot/api.enwaysport.com
```

### File Terdeploy dengan Nested Folder
Jika setelah extract ZIP hasilnya seperti `/api.enwaysport.com/backend/app/`, artinya saat buat ZIP kamu ZIP-nya folder `backend/` bukan isinya. Solusi:
```bash
# Di VPS, pindahkan isi ke level yang benar
mv /www/wwwroot/api.enwaysport.com/backend/* /www/wwwroot/api.enwaysport.com/
rmdir /www/wwwroot/api.enwaysport.com/backend
```

### CORS Error di Browser
- Pastikan `FRONTEND_URL` di `.env` backend = URL frontend yang benar
- Pastikan `config/cors.php` → `allowed_origins` sudah benar
- Jalankan `php artisan config:cache` setelah edit

### Tunnel Tidak Jalan
```bash
journalctl -u cloudflared -f
systemctl restart cloudflared
```

### React SPA — Page Not Found saat Refresh
- Pastikan konfigurasi Nginx sudah pakai `try_files $uri $uri/ /index.html`
- Restart Nginx: `nginx -t && systemctl reload nginx`
