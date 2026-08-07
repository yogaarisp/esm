# PRD — Enway Sport Management System

**Version:** 1.0  
**Date:** 7 August 2026  
**Product:** Enway Sport Management System  
**Document Type:** Product Requirements Document (PRD)  
**Target:** AI IDE / Coding Agent (Kiro AI, Antigravity, Cursor, etc.)

---

# 1. Product Overview

## 1.1 Background

Enway Sport menyediakan jasa video dokumentasi dan live streaming untuk kegiatan olahraga. Saat ini proses booking, penjadwalan, pembayaran, tracking pengerjaan, dan distribusi hasil video perlu dikelola dalam satu sistem agar operasional lebih rapi dan profesional.

Sistem ini akan menjadi **web-based management system** yang menghubungkan:

- Booking pelanggan
- Jadwal/lokasi/lapangan
- Paket layanan
- Invoice dan pembayaran
- Tracking progres pekerjaan
- Hasil video
- Dashboard dan laporan
- Portal pelanggan

## 1.2 Product Goal

Membangun satu sistem terintegrasi yang memungkinkan admin mengelola seluruh siklus pekerjaan:

**Booking → Konfirmasi → Shooting → Editing → Review → Upload → Pengiriman Hasil → Selesai**

Pelanggan dapat melihat status booking, invoice, pembayaran, progres pengerjaan, dan hasil video tanpa harus selalu menanyakan status kepada admin.

---

# 2. Objectives

## Primary Objectives

1. Mengurangi pencatatan manual.
2. Mencegah bentrok jadwal.
3. Mempermudah pengelolaan pembayaran dan piutang.
4. Memberikan tracking pekerjaan yang transparan.
5. Mempermudah distribusi hasil video.
6. Menyediakan dashboard operasional dan finansial.
7. Meningkatkan profesionalitas layanan Enway Sport.

## Success Indicators

- Tidak ada double booking pada slot yang sama.
- Admin dapat mengetahui jadwal harian dengan cepat.
- Status pembayaran setiap booking dapat diketahui.
- Status pengerjaan dapat dilacak melalui timeline.
- Pelanggan dapat mengakses invoice dan hasil video dari portal.
- Semua perubahan status penting memiliki timestamp dan catatan.

---

# 3. User Roles

## 3.1 Admin

Admin memiliki akses penuh untuk:

- Dashboard
- Pelanggan
- Booking
- Jadwal
- Paket layanan
- Lokasi/lapangan
- Invoice
- Pembayaran
- Tracking proyek
- Hasil video
- Laporan
- Pengaturan sistem

## 3.2 Customer

Customer hanya dapat mengakses data miliknya sendiri:

- Profil
- Booking
- Detail booking
- Invoice
- Status pembayaran
- Tracking proyek
- Hasil video

Customer tidak boleh melihat data customer lain.

---

# 4. Scope MVP

## Included

### Booking
- Membuat booking.
- Memilih customer.
- Memilih lokasi/lapangan.
- Memilih tanggal.
- Memilih jam mulai.
- Memilih jam selesai.
- Memilih paket layanan.
- Menambahkan catatan.
- Validasi bentrok jadwal.

### Customer
- CRUD customer oleh admin.
- Portal customer.
- Riwayat booking.

### Paket
- CRUD paket.
- Nama paket.
- Jenis layanan.
- Harga.
- Durasi.
- Deskripsi.
- Status aktif/nonaktif.

### Invoice
- Generate invoice otomatis.
- Nomor invoice unik.
- Total harga.
- DP.
- Sisa tagihan.
- Status pembayaran.
- Riwayat pembayaran.

### Project Tracking
- Timeline status.
- Timestamp.
- Catatan.
- User yang melakukan perubahan.

### Video Delivery
- Link Google Drive.
- Link YouTube.
- Link platform lain.
- Judul hasil.
- Catatan.
- Tanggal upload.
- Status terkirim.

### Dashboard
- Booking hari ini.
- Booking bulan ini.
- Pendapatan.
- Piutang.
- Project berjalan.
- Project selesai.
- Jadwal terdekat.

### Reports
- Booking.
- Pendapatan.
- Piutang.
- Pembayaran.
- Project selesai.

---

# 5. Booking Management

## 5.1 Booking Fields

Setiap booking minimal memiliki:

- Booking ID
- Booking Number
- Customer
- Event Name
- Location
- Field/Venue
- Service Package
- Booking Date
- Start Time
- End Time
- Notes
- Price
- Discount
- Final Price
- Booking Status
- Payment Status
- Created At
- Updated At

## 5.2 Booking Status

Gunakan status:

1. Draft
2. Menunggu Konfirmasi
3. Dikonfirmasi
4. Berlangsung
5. Selesai
6. Dibatalkan

Status booking berbeda dengan status project tracking dan payment.

## 5.3 Schedule Conflict Validation

Sistem wajib mencegah booking yang bentrok.

Conflict terjadi jika:

- Lokasi/lapangan sama
- Tanggal sama
- Waktu booking overlap

Contoh:

Booking A:
10:00–12:00

Booking B:
11:00–13:00

=> **Ditolak karena bentrok.**

Booking B:
12:00–14:00

=> **Diperbolehkan.**

Validasi harus dilakukan:

- Saat memilih jadwal di frontend.
- Saat submit booking.
- Saat update booking.

Validasi backend adalah sumber kebenaran utama.

---

# 6. Service Package Management

Admin dapat mengelola paket.

## Package Fields

- ID
- Package Name
- Service Type
- Description
- Duration
- Price
- Active Status
- Created At
- Updated At

## Service Type

Minimal:

- Video Documentation
- Live Streaming
- Video + Live Streaming

Sistem harus dibuat extensible sehingga jenis layanan baru dapat ditambahkan tanpa mengubah struktur besar aplikasi.

---

# 7. Customer Management

## Customer Fields

- ID
- Customer Code
- Name
- Email
- Phone
- WhatsApp
- Address
- Notes
- Password/Auth Data
- Status
- Created At
- Updated At

Customer dapat login untuk melihat data miliknya.

Admin dapat:

- Menambah customer.
- Mengubah customer.
- Menonaktifkan customer.
- Melihat riwayat booking customer.
- Melihat total transaksi customer.

---

# 8. Invoice & Payment

## 8.1 Invoice

Invoice dibuat otomatis setelah booking dikonfirmasi.

Invoice fields:

- Invoice ID
- Invoice Number
- Booking
- Customer
- Invoice Date
- Due Date
- Subtotal
- Discount
- Total
- Paid Amount
- Remaining Amount
- Payment Status
- Notes

Format nomor invoice harus unik dan mudah dibaca.

Contoh:

`INV-20260807-001`

## 8.2 Payment Status

Gunakan:

- Belum Bayar
- DP
- Lunas

### Rules

Jika:

`Paid Amount = 0`

=> Belum Bayar

Jika:

`Paid Amount > 0 AND Paid Amount < Total`

=> DP

Jika:

`Paid Amount >= Total`

=> Lunas

## 8.3 Payment History

Setiap pembayaran harus dicatat sebagai transaksi terpisah.

Fields:

- Payment ID
- Invoice
- Payment Date
- Amount
- Payment Method
- Reference Number
- Notes
- Recorded By
- Created At

Payment Method:

- Cash
- Transfer
- E-Wallet
- Other

Sistem harus menghitung:

`Remaining = Total - SUM(All Payments)`

Jangan menyimpan saldo sisa sebagai satu-satunya sumber data. Saldo harus dapat dihitung ulang dari payment history.

---

# 9. Project Tracking

Tracking harus memiliki pengalaman seperti tracking JNE/J&T.

## 9.1 Default Timeline

Urutan default:

1. Booking Dikonfirmasi
2. Shooting Berlangsung
3. Shooting Selesai
4. Proses Editing
5. Review Internal
6. Upload Hasil
7. Selesai / Terkirim

## 9.2 Tracking Record

Setiap timeline record memiliki:

- ID
- Booking/Project ID
- Status
- Title
- Description/Notes
- Timestamp
- Created By

Contoh:

```text
✓ Booking Dikonfirmasi
  07 Aug 2026 — 08:30
  Booking telah dikonfirmasi.

✓ Shooting Selesai
  07 Aug 2026 — 16:20
  Proses shooting selesai.

● Proses Editing
  Sedang berlangsung

○ Review Internal
  Menunggu

○ Upload Hasil
  Menunggu

○ Selesai / Terkirim
  Menunggu
```

## 9.3 Customer View

Customer melihat timeline dalam bentuk visual vertical timeline.

Status aktif harus terlihat jelas.

Status berikutnya ditampilkan sebagai pending.

Timeline tidak boleh hanya berupa tabel.

---

# 10. Video Delivery

Setelah video selesai, admin dapat menambahkan hasil.

## Video Result Fields

- ID
- Booking/Project
- Title
- Description
- Platform
- URL
- Thumbnail URL (optional)
- Uploaded At
- Delivered At
- Status
- Notes

Platform:

- Google Drive
- YouTube
- Other

Customer dapat membuka hasil melalui portal.

## Delivery Status

- Draft
- Ready
- Delivered

---

# 11. Automatic Customer Message

Setelah hasil tersedia, sistem menyediakan template pesan.

Contoh:

```text
Halo {customer_name},

Terima kasih telah menggunakan jasa Enway Sport.

Video untuk event "{event_name}" sudah selesai dan dapat diakses melalui:

{video_url}

Terima kasih.
Enway Sport
```

Minimal MVP menyediakan tombol:

**Copy Message**

Integrasi WhatsApp otomatis dapat dibuat sebagai tahap berikutnya.

---

# 12. Dashboard

Dashboard admin harus berorientasi pada operasional.

## Summary Cards

- Booking Hari Ini
- Booking Bulan Ini
- Pendapatan Bulan Ini
- Piutang
- Project Berjalan
- Project Selesai

## Today's Schedule

Tampilkan:

- Jam
- Customer
- Event
- Lokasi
- Paket
- Status
- Payment Status

## Upcoming Schedule

Tampilkan jadwal terdekat.

## Project Progress

Tampilkan project yang belum selesai beserta status tracking terakhir.

---

# 13. Calendar / Schedule

Sediakan tampilan:

- Daily
- Weekly
- Monthly

Setiap booking ditampilkan berdasarkan:

- Tanggal
- Start time
- End time
- Lokasi
- Customer
- Status

Calendar harus membantu admin mendeteksi jadwal padat dan potensi bentrok.

---

# 14. Reports

## Booking Report

Filter:

- Date range
- Customer
- Location
- Package
- Booking status

## Payment Report

Filter:

- Date range
- Payment status
- Payment method

Data:

- Invoice
- Customer
- Total
- Paid
- Remaining
- Status

## Revenue Report

Minimal:

- Total revenue
- Total paid
- Total outstanding

## Project Report

- Total project
- In progress
- Completed
- Cancelled

Export CSV/Excel dapat disiapkan sebagai enhancement.

---

# 15. Admin Pages

Minimum pages:

```text
/login

/dashboard

/customers
/customers/create
/customers/{id}

/bookings
/bookings/create
/bookings/{id}
/bookings/{id}/edit

/calendar

/packages
/packages/create
/packages/{id}/edit

/locations
/locations/create
/locations/{id}/edit

/invoices
/invoices/{id}

/payments

/projects
/projects/{id}/tracking
/projects/{id}/results

/reports
/reports/bookings
/reports/payments
/reports/revenue
/reports/projects

/settings
```

---

# 16. Customer Pages

```text
/customer/login

/customer/dashboard

/customer/bookings
/customer/bookings/{id}

/customer/invoices
/customer/invoices/{id}

/customer/projects/{id}

/customer/results
```

Customer dashboard minimal menampilkan:

- Booking aktif
- Status pembayaran
- Progress project
- Hasil video terbaru

---

# 17. Database Design

Gunakan relational database.

Recommended:

**MySQL / MariaDB**

## Main Tables

### users

- id
- name
- email
- password
- role
- status
- timestamps

### customers

- id
- customer_code
- name
- email
- phone
- whatsapp
- address
- notes
- status
- timestamps

### locations

- id
- name
- address
- description
- status
- timestamps

### fields

- id
- location_id
- name
- description
- status
- timestamps

### service_packages

- id
- name
- service_type
- description
- duration
- price
- status
- timestamps

### bookings

- id
- booking_number
- customer_id
- location_id
- field_id
- package_id
- event_name
- booking_date
- start_time
- end_time
- subtotal
- discount
- total
- booking_status
- payment_status
- notes
- timestamps

### invoices

- id
- invoice_number
- booking_id
- customer_id
- invoice_date
- due_date
- subtotal
- discount
- total
- status
- notes
- timestamps

### payments

- id
- invoice_id
- amount
- payment_date
- payment_method
- reference_number
- notes
- recorded_by
- timestamps

### project_trackings

- id
- booking_id
- status
- title
- notes
- tracked_at
- created_by
- timestamps

### video_results

- id
- booking_id
- title
- description
- platform
- url
- thumbnail_url
- status
- uploaded_at
- delivered_at
- notes
- timestamps

---

# 18. Database Relationships

```text
User
 └── records payments / tracking

Customer
 └── has many Bookings
       └── belongs to Location
       └── belongs to Field
       └── belongs to Service Package
       └── has one Invoice
              └── has many Payments
       └── has many Project Tracking
       └── has many Video Results

Location
 └── has many Fields

Field
 └── has many Bookings

Service Package
 └── has many Bookings
```

---

# 19. Recommended Tech Stack

Use a modern but maintainable stack.

## Backend

- Laravel
- PHP 8.3+
- REST API or Laravel web architecture
- MySQL/MariaDB
- Laravel Sanctum for authentication if SPA/API architecture is used

## Frontend

Preferred:

- React
- TypeScript
- Vite
- Tailwind CSS
- shadcn/ui
- Lucide Icons

Animations:

- Framer Motion where useful

## Deployment

Application should be deployable to:

- VPS
- aaPanel
- Nginx
- MySQL/MariaDB

The architecture should avoid unnecessary infrastructure complexity for MVP.

---

# 20. UI / UX Requirements

The application should look like a professional SaaS dashboard, not an old-fashioned CRUD application.

## Design Direction

- Modern
- Clean
- Professional
- Responsive
- Mobile friendly
- Rounded cards
- Clear visual hierarchy
- Soft shadows
- Consistent spacing
- Smooth transitions
- Accessible contrast

## Admin Layout

Desktop:

```text
┌──────────────────────────────────────────────┐
│ Topbar                       User Profile    │
├──────────────┬───────────────────────────────┤
│ Sidebar      │                               │
│              │ Dashboard Content             │
│ Dashboard    │                               │
│ Bookings     │                               │
│ Calendar     │                               │
│ Customers    │                               │
│ Packages     │                               │
│ Invoices     │                               │
│ Projects     │                               │
│ Reports      │                               │
│ Settings     │                               │
└──────────────┴───────────────────────────────┘
```

Mobile:

- Sidebar berubah menjadi drawer/bottom navigation.
- Table menjadi card/list responsive.
- Timeline tetap mudah dibaca.
- Form booking harus nyaman digunakan melalui smartphone.

---

# 21. Booking UX

Booking form harus dibuat bertahap dan mudah dipahami.

Recommended flow:

```text
1. Customer
       ↓
2. Event
       ↓
3. Location / Field
       ↓
4. Date & Time
       ↓
5. Package
       ↓
6. Price
       ↓
7. Confirmation
```

Saat memilih tanggal dan waktu, sistem harus memberikan feedback bentrok secara langsung.

Contoh:

```text
⚠ Jadwal Bentrok

Lapangan 1 sudah memiliki booking:

07 Aug 2026
10:00 — 12:00

Silakan pilih waktu lain.
```

---

# 22. Project Detail UX

Halaman project detail menjadi halaman utama operasional.

Struktur:

```text
Project Header
├── Event Name
├── Customer
├── Date
├── Location
├── Package
└── Payment Status

Progress Timeline
├── ✓ Booking Dikonfirmasi
├── ✓ Shooting Selesai
├── ● Proses Editing
├── ○ Review Internal
├── ○ Upload Hasil
└── ○ Selesai / Terkirim

Payment Summary
├── Total
├── Paid
└── Remaining

Video Results
├── Video 1
├── Video 2
└── Add Result

Activity / Notes
```

---

# 23. Business Rules

## Booking

1. Booking number harus unik.
2. Booking tidak boleh overlap pada field yang sama.
3. Backend wajib melakukan validasi conflict.
4. Booking yang cancelled tidak dihitung sebagai conflict.
5. Booking yang sudah selesai tetap masuk history.

## Payment

1. Total payment tidak boleh menghasilkan saldo negatif.
2. Setiap pembayaran dicatat sebagai transaksi.
3. Status pembayaran dihitung dari total payment.
4. Lunas jika total payment >= invoice total.
5. DP jika payment > 0 dan < invoice total.

## Tracking

1. Tracking memiliki urutan status.
2. Setiap perubahan status dicatat.
3. Timestamp tidak boleh hilang.
4. Admin dapat menambahkan catatan.
5. Customer hanya dapat melihat tracking.

## Video

1. Hasil video hanya dapat diakses customer pemilik booking.
2. URL harus disimpan dalam database.
3. Admin dapat menambahkan lebih dari satu hasil video.
4. Status delivered menandakan hasil sudah dikirim kepada customer.

---

# 24. Authentication & Authorization

## Admin

Authentication wajib.

Authorization:

```text
Admin
 ├── Full CRUD
 ├── Manage payments
 ├── Manage tracking
 ├── Manage results
 └── View reports
```

## Customer

Customer hanya boleh:

```text
View Own Profile
View Own Bookings
View Own Invoice
View Own Payment Status
View Own Tracking
View Own Video Results
```

Backend harus melakukan authorization.

Jangan hanya menyembunyikan menu frontend.

---

# 25. Audit Trail

Untuk data penting, simpan informasi:

- Who
- What
- When

Minimal untuk:

- Payment
- Booking status
- Project tracking
- Video delivery

Contoh:

```text
07 Aug 2026 14:30
Admin Yoga
Mengubah status project:
"Proses Editing" → "Review Internal"
```

---

# 26. Notifications

MVP dapat menggunakan in-app notifications.

Contoh:

- Booking dikonfirmasi.
- Pembayaran diterima.
- Project masuk tahap editing.
- Video selesai.
- Hasil video tersedia.

WhatsApp automation bukan requirement MVP, tetapi struktur sistem harus memungkinkan integrasi tersebut di masa depan.

---

# 27. API Design

Jika menggunakan SPA/API architecture, endpoint minimal:

```text
POST   /api/auth/login
POST   /api/auth/logout
GET    /api/me

GET    /api/customers
POST   /api/customers
GET    /api/customers/{id}
PUT    /api/customers/{id}
DELETE /api/customers/{id}

GET    /api/locations
POST   /api/locations
PUT    /api/locations/{id}

GET    /api/fields
POST   /api/fields
PUT    /api/fields/{id}

GET    /api/packages
POST   /api/packages
PUT    /api/packages/{id}

GET    /api/bookings
POST   /api/bookings
GET    /api/bookings/{id}
PUT    /api/bookings/{id}
DELETE /api/bookings/{id}

GET    /api/bookings/check-conflict

GET    /api/invoices
GET    /api/invoices/{id}

GET    /api/payments
POST   /api/payments

GET    /api/projects/{id}/tracking
POST   /api/projects/{id}/tracking

GET    /api/projects/{id}/results
POST   /api/projects/{id}/results
PUT    /api/projects/{id}/results/{resultId}

GET    /api/dashboard
GET    /api/reports/bookings
GET    /api/reports/payments
GET    /api/reports/revenue
GET    /api/reports/projects
```

API response harus konsisten.

Recommended:

```json
{
  "success": true,
  "message": "Booking created successfully",
  "data": {}
}
```

Error:

```json
{
  "success": false,
  "message": "Schedule conflict",
  "errors": {}
}
```

---

# 28. Validation

Frontend validation diperlukan untuk UX.

Backend validation wajib untuk security dan data integrity.

Minimal:

### Booking

- Customer required
- Location required
- Field required
- Date required
- Start time required
- End time required
- End time > start time
- Package required

### Payment

- Amount > 0
- Invoice valid
- Amount tidak menyebabkan saldo negatif

### Video Result

- Title required
- Platform required
- Valid URL required

---

# 29. Security Requirements

- Password wajib di-hash.
- Authentication menggunakan session/token yang aman.
- Authorization pada backend.
- CSRF protection jika menggunakan session-based web.
- Validasi semua input.
- Escape output.
- SQL injection prevention menggunakan ORM/query parameterization.
- Customer tidak boleh mengakses ID milik customer lain.
- Jangan expose sensitive database fields.
- Gunakan HTTPS pada production.

---

# 30. Error & Empty States

Semua halaman harus memiliki:

### Loading State

Skeleton/spinner yang konsisten.

### Empty State

Contoh:

```text
Belum ada booking

Belum ada booking yang tercatat.
[ + Buat Booking ]
```

### Error State

```text
Terjadi kesalahan

Data gagal dimuat.
[Coba Lagi]
```

### Success Feedback

Gunakan toast/notification setelah:

- Create
- Update
- Delete
- Payment
- Tracking update
- Video result update

---

# 31. Non-Functional Requirements

## Performance

- Page load cepat.
- API response efisien.
- Pagination untuk data besar.
- Database indexing pada kolom pencarian/filter.
- Hindari N+1 query.

## Responsive

Harus berjalan baik pada:

- Desktop
- Laptop
- Tablet
- Smartphone

## Accessibility

- Keyboard accessible.
- Form memiliki label.
- Contrast cukup.
- Error message jelas.
- Icon tidak menjadi satu-satunya indikator.

---

# 32. Recommended Database Indexes

Minimal index:

```text
bookings.booking_number
bookings.customer_id
bookings.location_id
bookings.field_id
bookings.booking_date
bookings.booking_status

invoices.invoice_number
invoices.customer_id
invoices.booking_id
invoices.status

payments.invoice_id
payments.payment_date

project_trackings.booking_id
project_trackings.tracked_at

video_results.booking_id
```

Untuk conflict checking, query harus mengoptimalkan:

```text
field_id + booking_date + start_time + end_time
```

---

# 33. MVP Development Phases

## Phase 1 — Foundation

- Project setup
- Database
- Authentication
- Role/authorization
- Layout
- Base components

## Phase 2 — Master Data

- Customers
- Locations
- Fields
- Service Packages

## Phase 3 — Booking

- Create booking
- Edit booking
- Detail booking
- Schedule validation
- Calendar
- Booking status

## Phase 4 — Invoice & Payment

- Invoice generation
- Payment history
- DP
- Lunas
- Outstanding calculation

## Phase 5 — Project Tracking

- Timeline
- Status update
- Timestamp
- Notes
- Customer tracking view

## Phase 6 — Video Delivery

- Video result
- Link management
- Delivery status
- Customer result page
- Copy message

## Phase 7 — Dashboard & Reports

- Dashboard
- Revenue
- Outstanding
- Booking report
- Payment report
- Project report

## Phase 8 — Polish

- Responsive
- Loading states
- Empty states
- Error handling
- Accessibility
- Security review
- Performance optimization

---

# 34. Future Enhancements

Tidak termasuk MVP, tetapi arsitektur sebaiknya siap untuk:

- WhatsApp API integration
- Automatic WhatsApp notification
- Online payment gateway
- Customer self-booking
- Digital payment proof upload
- Automated invoice PDF
- Automated receipt PDF
- Google Calendar integration
- Google Drive integration
- YouTube integration
- Multiple admin roles
- Staff/cameraman assignment
- Equipment management
- Promo/discount codes
- Customer loyalty
- Advanced analytics

---

# 35. Definition of Done

Feature dianggap selesai jika:

1. Database migration tersedia.
2. Model/entity tersedia.
3. Backend validation tersedia.
4. Authorization tersedia.
5. API/controller tersedia.
6. Frontend UI tersedia.
7. Loading state tersedia.
8. Empty state tersedia.
9. Error handling tersedia.
10. Success notification tersedia.
11. Responsive pada mobile.
12. Tidak menghasilkan console error.
13. Tidak ada broken navigation.
14. Data tersimpan dengan benar.
15. Relasi database berjalan.
16. Feature dapat digunakan end-to-end.

---

# 36. Acceptance Criteria — Core Flow

## Scenario A — Create Booking

**Given** admin membuat booking baru.

**When** admin memilih:

- Customer
- Location
- Field
- Date
- Start Time
- End Time
- Package

**Then** sistem:

- Memvalidasi data.
- Mengecek conflict.
- Menghitung total.
- Membuat booking number.
- Membuat booking.
- Membuat invoice.
- Menampilkan detail booking.

---

## Scenario B — Schedule Conflict

**Given** Field A memiliki booking:

`10:00–12:00`

**When** admin membuat booking baru:

`11:00–13:00`

**Then**

Sistem menolak booking dan menampilkan informasi conflict.

---

## Scenario C — Payment DP

**Given**

Invoice:

`Rp1.000.000`

**When**

Customer membayar:

`Rp300.000`

**Then**

Payment status:

`DP`

Remaining:

`Rp700.000`

Payment history memiliki satu transaksi Rp300.000.

---

## Scenario D — Payment Lunas

**Given**

Invoice:

`Rp1.000.000`

Paid:

`Rp700.000`

**When**

Customer membayar:

`Rp300.000`

**Then**

Paid:

`Rp1.000.000`

Remaining:

`Rp0`

Status:

`Lunas`

---

## Scenario E — Tracking

**Given** project berada pada:

`Proses Editing`

**When** admin mengubah status menjadi:

`Review Internal`

**Then**

Timeline menampilkan:

- Proses Editing sebagai completed.
- Review Internal sebagai active/completed sesuai implementasi.
- Timestamp perubahan.
- Admin yang melakukan perubahan.
- Catatan jika ada.

---

## Scenario F — Video Delivery

**Given** project sudah masuk tahap Upload Hasil.

**When** admin menambahkan link Google Drive.

**Then**

Customer dapat melihat:

- Judul video
- Platform
- Tombol buka video
- Status hasil
- Tanggal tersedia

Customer tidak dapat melihat hasil milik customer lain.

---

# 37. AI Coding Agent Instructions

Dokumen ini ditujukan untuk AI coding agent.

Agent **JANGAN langsung membuat seluruh aplikasi dalam satu langkah tanpa validasi arsitektur.**

Urutan implementasi:

```text
1. Analyze PRD
2. Propose architecture
3. Create database schema
4. Create migrations
5. Create models
6. Create authentication
7. Implement master data
8. Implement booking
9. Implement conflict validation
10. Implement invoice
11. Implement payment
12. Implement project tracking
13. Implement video delivery
14. Implement customer portal
15. Implement dashboard
16. Implement reports
17. Test core workflows
18. Fix bugs
19. Polish responsive UI
20. Final verification
```

## Coding Principles

- Gunakan clean architecture yang proporsional.
- Jangan over-engineer MVP.
- Hindari duplicate logic.
- Business rules harus berada di backend/domain/service layer yang sesuai.
- Jangan mempercayai data dari frontend.
- Gunakan reusable components.
- Gunakan reusable form validation.
- Gunakan reusable table/list components.
- Gunakan reusable modal/dialog.
- Gunakan consistent API response.
- Gunakan database transactions untuk operasi penting.
- Jangan menghapus data penting secara permanen tanpa alasan.
- Gunakan soft delete bila diperlukan untuk master data.

---

# 38. AI Agent Task Format

Setiap implementasi feature sebaiknya menggunakan format:

```text
FEATURE:
[Feature name]

OBJECTIVE:
[What needs to be achieved]

REQUIREMENTS:
[List requirements]

DATABASE:
[Tables/columns/relations]

BACKEND:
[Models/services/controllers/API]

FRONTEND:
[Pages/components/forms]

VALIDATION:
[Validation rules]

AUTHORIZATION:
[Who can access]

ACCEPTANCE CRITERIA:
[Expected behavior]

TEST:
[Test cases]
```

AI agent harus menyelesaikan feature secara end-to-end sebelum berpindah ke feature berikutnya.

---

# 39. Priority Matrix

## P0 — Critical MVP

- Authentication
- Customer
- Location
- Field
- Package
- Booking
- Conflict validation
- Invoice
- Payment
- Project tracking
- Video results
- Customer portal

## P1 — Important

- Dashboard
- Calendar
- Reports
- Audit trail
- Notifications
- Responsive polish

## P2 — Enhancement

- WhatsApp automation
- Payment gateway
- Google Calendar
- Google Drive API
- YouTube API
- Automated PDF

---

# 40. Final Product Flow

The complete system should support this flow:

```text
CUSTOMER
   │
   ▼
BOOKING
   │
   ├── Select Location / Field
   ├── Select Date / Time
   ├── Select Package
   └── Validate Conflict
   │
   ▼
BOOKING CONFIRMED
   │
   ▼
INVOICE CREATED
   │
   ├── Belum Bayar
   ├── DP
   └── Lunas
   │
   ▼
SHOOTING
   │
   ▼
SHOOTING SELESAI
   │
   ▼
EDITING
   │
   ▼
INTERNAL REVIEW
   │
   ▼
UPLOAD RESULT
   │
   ├── Google Drive
   ├── YouTube
   └── Other
   │
   ▼
CUSTOMER NOTIFIED
   │
   ▼
SELESAI / TERKIRIM
```

---

# 41. Final UX Principle

Sistem harus membuat admin dapat menjawab tiga pertanyaan utama dalam beberapa detik:

### 1. "Hari ini ada pekerjaan apa?"

Jawab melalui Dashboard + Calendar.

### 2. "Customer ini sudah bayar berapa?"

Jawab melalui Booking + Invoice + Payment History.

### 3. "Video customer ini sudah sampai mana?"

Jawab melalui Project Tracking + Video Results.

Jika ketiga pertanyaan tersebut dapat dijawab dengan cepat, maka sistem telah memenuhi tujuan utama operasional Enway Sport.
