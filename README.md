# Enway Sport Management System

Sistem manajemen operasional untuk jasa video dokumentasi dan live streaming olahraga.

## Stack

| Layer | Tech |
|---|---|
| Backend | Laravel 11, PHP 8.2, MySQL 8 |
| Auth | Laravel Sanctum (token-based) |
| Frontend | React 18, TypeScript, Vite, Tailwind CSS |
| State | Zustand + TanStack Query v5 |
| Forms | React Hook Form + Zod |

## Struktur Proyek

```
esm/
├── backend/     ← Laravel REST API (port 8000)
├── frontend/    ← React SPA (port 5173)
├── README.md
├── DEPLOY_AAPANEL.md   ← Tutorial deploy ke aaPanel
└── PRD_Enway_Sport_Management_System.md
```

## Menjalankan Lokal

### Backend

```bash
cd backend
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate --seed
php artisan serve --port=8000
```

### Frontend

```bash
cd frontend
npm install
npm run dev
# Buka http://localhost:5173
```

## Default Login

| Role | Email | Password |
|---|---|---|
| Admin | admin@enwaysport.com | password |
| Customer | budi@example.com | password |
| Customer | sari@example.com | password |

> ⚠️ Ganti password setelah deploy ke production!

## Fitur Phase 1 (Selesai)

- [x] Authentication admin & customer (dual model)
- [x] Role-based authorization (middleware)
- [x] CRUD Customers, Locations, Fields, Packages
- [x] Booking dengan conflict validation real-time
- [x] Invoice auto-generate saat booking dikonfirmasi
- [x] Payment recording (DP → Lunas)
- [x] Project tracking timeline (7 tahap)
- [x] Video delivery + copy message
- [x] Dashboard operasional
- [x] Calendar (daily/weekly/monthly)
- [x] Laporan (revenue, booking, payment, project)
- [x] Customer portal (booking, invoice, tracking, video)
- [x] Data isolation per customer
- [x] Responsive UI (desktop & mobile)

## API Base URL

- Dev: `http://localhost:8000/api`
- Prod: `https://api.enwaysport.com/api`

## Deploy

Lihat [DEPLOY_AAPANEL.md](./DEPLOY_AAPANEL.md) untuk tutorial lengkap.
