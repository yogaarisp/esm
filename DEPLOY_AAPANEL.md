# Tutorial Deploy Enway Sport ke aaPanel

> **Setup:** Backend Laravel + Frontend React (SPA) + MySQL di aaPanel  
> **Subdomain:** Dikelola via Cloudflare Tunnel  
> **Asumsi:** aaPanel sudah terinstall di VPS

---

## Gambaran Arsitektur

```
Internet
  │
  ▼
Cloudflare Tunnel
  │
  ├── api.enwaysport.com  →  Nginx (port 8080) → Laravel
  └── app.enwaysport.com  →  Nginx (port 80)   → React SPA (static files)

aaPanel VPS
  ├── /www/wwwroot/api.enwaysport.com/   ← Laravel backend
  ├── /www/wwwroot/app.enwaysport.com/   ← React build (dist/)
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

### 2.2 Upload File Backend

Di komputer lokal, buat ZIP dari folder `backend/` (kecuali `vendor/` dan `.env`):

**Windows PowerShell:**
```powershell
# Masuk ke folder backend
cd C:\laragon\www\esm\backend

# Buat ZIP (exclude vendor dan .env)
Compress-Archive -Path * -DestinationPath ..\backend_deploy.zip
# Nanti hapus vendor dari ZIP di aaPanel
```

> **Cara lebih mudah:** Upload via **aaPanel → Files → Upload**, atau gunakan **FTP (FileZilla)**.

**Di aaPanel File Manager:**
1. Buka **Files** → navigasi ke `/www/wwwroot/api.enwaysport.com/`
2. Hapus file default yang ada (`index.html`, dll)
3. **Upload** file `backend_deploy.zip`
4. **Extract** di tempat
5. Pastikan struktur folder benar:
   ```
   /www/wwwroot/api.enwaysport.com/
   ├── app/
   ├── bootstrap/
   ├── config/
   ├── database/
   ├── public/       ← ini yang jadi webroot Nginx
   ├── routes/
   ├── storage/
   └── ...
   ```

### 2.3 Install Composer Dependencies

Buka **aaPanel → Terminal** (atau SSH ke VPS):

```bash
cd /www/wwwroot/api.enwaysport.com

# Install dependencies
composer install --optimize-autoloader --no-dev

# Set permissions
chmod -R 755 storage bootstrap/cache
chown -R www:www storage bootstrap/cache
```

### 2.4 Buat File .env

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

### 2.5 Generate Key & Migrate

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

### 2.6 Konfigurasi Nginx untuk Backend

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

Sebelum build, update file `.env.production` di frontend:

```bash
# Buat file frontend/.env.production
```

Isi:
```env
VITE_API_URL=https://api.enwaysport.com/api
```

Kemudian build:

```powershell
cd C:\laragon\www\esm\frontend

# Build production
npm run build
```

Hasil build ada di folder `frontend/dist/`.

### 3.2 Buat Website untuk Frontend

1. **aaPanel → Website → Add Site**
2. Isi:
   - **Domain:** `app.enwaysport.com`
   - **Root Directory:** `/www/wwwroot/app.enwaysport.com`
   - **PHP Version:** Tidak perlu PHP (pilih **Pure Static**)
3. Klik **Submit**

### 3.3 Upload Frontend Build

1. **Compress** folder `frontend/dist/` menjadi `frontend_dist.zip`

   ```powershell
   cd C:\laragon\www\esm\frontend
   Compress-Archive -Path dist\* -DestinationPath ..\frontend_dist.zip
   ```

2. Di **aaPanel → Files** → navigasi ke `/www/wwwroot/app.enwaysport.com/`
3. Hapus file default
4. Upload `frontend_dist.zip`
5. Extract di tempat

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
    'paths'              => ['api/*'],
    'allowed_methods'    => ['*'],
    'allowed_origins'    => ['https://app.enwaysport.com'],
    'allowed_headers'    => ['*'],
    'exposed_headers'    => [],
    'max_age'            => 0,
    'supports_credentials' => false,
];
```

Juga update `.env`:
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
# Download cloudflared
wget https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64.deb
dpkg -i cloudflared-linux-amd64.deb

# Verifikasi
cloudflared --version
```

### 5.2 Login ke Cloudflare

```bash
cloudflared tunnel login
```
Ikuti link yang muncul → login di browser → pilih domain kamu.

### 5.3 Buat Tunnel

```bash
# Buat tunnel baru
cloudflared tunnel create enway-sport

# Catat Tunnel ID yang muncul, contoh:
# Tunnel credentials written to /root/.cloudflared/abc123-xxxx.json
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

> **Catatan:** Kedua subdomain mengarah ke port 80 karena Nginx yang membedakan berdasarkan `server_name`.

### 5.5 Buat DNS Record di Cloudflare

```bash
cloudflared tunnel route dns enway-sport app.enwaysport.com
cloudflared tunnel route dns enway-sport api.enwaysport.com
```

Atau manual di **Cloudflare Dashboard → DNS**:
- Tambah record **CNAME**: `app` → `abc123-xxxx.cfargotunnel.com`
- Tambah record **CNAME**: `api` → `abc123-xxxx.cfargotunnel.com`

### 5.6 Jalankan Tunnel sebagai Service

```bash
# Install sebagai systemd service
cloudflared service install

# Start service
systemctl start cloudflared
systemctl enable cloudflared

# Cek status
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
```bash
cd /www/wwwroot/api.enwaysport.com

# Pull / upload file baru
git pull  # jika pakai git

# Update dependencies jika ada perubahan composer.json
composer install --optimize-autoloader --no-dev

# Jalankan migration baru jika ada
php artisan migrate --force

# Clear dan rebuild cache
php artisan optimize:clear
php artisan optimize
```

### Update Frontend
```powershell
# Di komputer lokal
cd C:\laragon\www\esm\frontend
npm run build

# Upload dist/ ke /www/wwwroot/app.enwaysport.com/
# Hapus file lama dulu, upload yang baru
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
| Backend Dir | `/www/wwwroot/api.enwaysport.com` |
| Frontend Dir | `/www/wwwroot/app.enwaysport.com` |

> ⚠️ **Ganti password admin default setelah deploy!**  
> Masuk ke `/admin` → Settings → ubah password.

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

### CORS Error di Browser
- Pastikan `FRONTEND_URL` di `.env` backend = URL frontend yang benar
- Pastikan `config/cors.php` → `allowed_origins` sudah benar
- Jalankan `php artisan config:cache` setelah edit

### Tunnel Tidak Jalan
```bash
# Cek log cloudflared
journalctl -u cloudflared -f

# Restart
systemctl restart cloudflared
```

### React SPA — Page Not Found saat Refresh
- Pastikan konfigurasi Nginx sudah pakai `try_files $uri $uri/ /index.html`
- Restart Nginx: `nginx -t && systemctl reload nginx`
