# Catatan Hosting Gratis untuk ESM (Laravel + Vite/TS)

> Stack: **Laravel (API backend)** + **Vite/React/TypeScript (frontend)**
> Kebutuhan: **Gratis** dan **tanpa cold start**

---

## 1. Arsitektur Recommended (Split Deploy)

```
Frontend (Vite/TS)  →  Cloudflare Pages / Vercel   (gratis, no cold start)
Backend  (Laravel)  →  Oracle Cloud Always Free VM (gratis, no cold start)
Database            →  MySQL di VM yang sama, atau Supabase Postgres free
```

**Alur deploy singkat:**
1. Build frontend → deploy ke Vercel/Cloudflare Pages
2. Point `VITE_API_URL` ke domain Laravel di Oracle
3. Di Oracle: Ubuntu + Nginx + PHP 8.2 + Composer + MySQL + SSL (Let's Encrypt)
4. Set CORS di Laravel agar domain frontend diizinkan

---

## 2. Opsi Backend Laravel GRATIS + Tanpa Cold Start

### 2.1 Oracle Cloud Always Free (PALING RECOMMENDED)
- 2 VM AMD **atau** 4 ARM Ampere **gratis selamanya**
- Bisa install Laravel + MySQL/MariaDB + Nginx sendiri
- **Tidak ada cold start** (VPS 24/7)
- Cocok production kecil–menengah
- Perlu setup sendiri (Docker/Nginx/SSL)

### 2.2 Google Cloud Always Free
- 1x `e2-micro` gratis selamanya
- Sama seperti Oracle: VPS always-on
- Spesifikasi lebih kecil dari Oracle ARM

### 2.3 Shared Hosting PHP Gratis (Paling Gampang, Terbatas)
- InfinityFree, 000webhost, AwardSpace
- Always-on (shared hosting, bukan serverless)
- Limit: CPU, storage, no SSH/composer kadang ribet, domain subdomain freemium
- Cocok untuk demo/MVP, kurang ideal production serius

---

## 3. Opsi GRATIS tapi ADA Cold Start (Hindari)

| Platform | Catatan |
|----------|---------|
| Render free | Sleep setelah idle ~15 menit |
| Railway free trial | Quota habis / sleep |
| Fly.io free | Limited; bisa sleep |
| Laravel Cloud | Berbayar (tidak free forever) |
| Heroku | Sudah tidak free |

---

## 4. Kenapa Vercel/Supabase TIDAK Cocok untuk Laravel

- **Vercel** = Node/serverless/static (bukan PHP long-running)
- **Supabase** = Postgres + auth + edge functions (bukan Laravel runtime)

Keduanya tetap berguna:
- **Vercel / Cloudflare Pages** → untuk frontend Vite/TS (gratis, no cold start)
- **Supabase** → bisa dipakai sebagai database Postgres gratis untuk Laravel

---

## 5. Ringkasan Jujur

| Kebutuhan | Jawaban |
|-----------|---------|
| Laravel free seperti Vercel? | **Tidak ada** yang semudah itu |
| Free + no cold start? | **Oracle Cloud Always Free** (terbaik) |
| Paling gampang tanpa VPS? | Shared hosting free (terbatas) |
| Frontend saja free no cold start? | Vercel / Cloudflare Pages |

---

## 6. Langkah Selanjutnya (Opsional)

- [ ] Panduan deploy Laravel ke Oracle Cloud Free
- [ ] Setup split deploy (frontend Vercel + backend VPS)
- [ ] Cek kesiapan project untuk production (CORS, `.env`, build, dsb)