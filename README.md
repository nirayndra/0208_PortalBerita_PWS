**FINAL PROJECT PENGEMBANGAN WEB SERVICE**

| | |
|---|---|
| **Nama** | Nirayndra Sari Faadia Jasmine |
| **Kelas** | E |
| **NIM** | 20250140208 |

Pada final project ini saya mengambil tema **Pelayanan Publik** untuk project **Portal Berita**. 

| | |
|---|---|
| Repository | https://github.com/nirayndra/0208_PortalBerita_PWS.git |
| Deploy (Vercel) | https://0208-portal-berita-pws.vercel.app |
| Swagger UI | https://0208-portal-berita-pws.vercel.app/api-docs |

**USE CASE DIAGRAM**
![alt text](UseCase-1.png)

**ERD**
![alt text](ERD-Chen.png)

## Progress Pengerjaan

### Minggu 1 (16 s.d. 22 Des 2026): Perancangan

1. Menentukan tema (Backend Portal Berita & Informasi Publik Daerah), fitur, dan teknologi
2. ERD: pengguna, kategori, artikel, komentar, pengumuman
3. Use Case Diagram: aktor Reader dan Admin

### Minggu 2 (23 s.d. 29 Des 2026): Eksekusi dan penyelesaian

1. Finalisasi ERD: tabel penghubung `artikel_kategori`, Pengumuman menggantikan Bookmark
2. Inisialisasi project Node.js, instalasi dependency, `.gitignore`
3. Konfigurasi database (`config/config.js`, `config/db.js`) dan koneksi PostgreSQL dengan Sequelize
4. Model Sequelize dan relasinya: Pengguna, Kategori, Artikel, ArtikelKategori, Komentar, Pengumuman
5. Error handler terpusat dan entry point `index.js`
6. Dokumentasi Swagger/OpenAPI di `/api-docs`
7. Autentikasi: JWT access token dan refresh token (rotasi), middleware `auth` dan `role`, seeder Admin
8. Auth: register, login, refresh token, logout, profil saya
9. CRUDS Kategori
10. CRUDS Artikel (relasi Many-to-Many, pencarian, filter, upload thumbnail)

## Teknologi

| Komponen | Teknologi |
|----------|-----------|
| Backend | Node.js, Express.js 5 |
| Database dan ORM | PostgreSQL, Sequelize 6 |
| Keamanan | JWT (access dan refresh token), bcrypt, middleware role, rate limit |
| Validasi | express-validator |
| Upload file | Multer (disimpan lokal atau di Supabase Storage) |
| Dokumentasi API | Swagger UI + OpenAPI 3.0.3 statis (`docs/openapi.json`) |
| Pengujian | Node.js test runner (`node:test`) |
| Deployment | Vercel (API), Supabase (PostgreSQL dan Storage) |

## Role

| Role | Hak akses |
|------|-----------|
| Reader | Register dan login. Membaca artikel, kategori, dan pengumuman. Menulis, mengubah, dan menghapus komentar sendiri. |
| Admin | Semua hak Reader. Mengelola kategori, artikel (termasuk thumbnail), pengumuman, memoderasi komentar, dan mengelola akun pengguna. |

## Fitur

Lima fitur utama, masing-masing mencakup **CRUDS** (Create, Read, Update, Delete, Search):

| No | Fitur | Keterangan |
|----|-------|------------|
| 1 | Artikel | Admin mengelola artikel dan thumbnail. Publik membaca dan mencari artikel `published`. |
| 2 | Kategori | Admin mengelola kategori. Satu artikel dapat memiliki beberapa kategori (Many-to-Many). |
| 3 | Komentar | Reader mengelola komentar sendiri. Admin memoderasi semua komentar. |
| 4 | Pengumuman | Admin mengelola pengumuman resmi daerah. Publik melihat dan mencari pengumuman yang masih berlaku. |
| 5 | Pengguna | Admin mengelola akun pengguna. |

Ditambah autentikasi (Register, Login, Refresh Token) dan otorisasi berbasis role `admin` dan `reader`.

## Struktur Folder

```
├── api/index.js         # titik masuk Vercel (serverless)
├── config/
│   ├── config.js        # pengaturan koneksi database (POSTGRES_URL atau DB_*)
│   └── db.js            # connectDatabase(): tes koneksi dan buat tabel
├── controller/          # logika setiap endpoint
├── docs/                # openapi.json, swagger.js, ERD, Use Case, panduan deploy
├── middleware/          # auth, role, validate, upload, errorhandler, validators/
├── models/              # model Sequelize; index.js memuat semua model dan relasinya
├── routes/              # api.js menggabungkan route per fitur
├── scripts/             # syncdatabase.js
├── seeders/             # seedadmin.js
├── tests/               # tes otomatis
├── uploads/             # thumbnail (lokal)
├── utils/               # AppError, JWT, slug, paginasi, respon, storage
├── index.js             # aplikasi Express dan penjalan server lokal
├── vercel.json          # konfigurasi Vercel
└── .env.example         # contoh environment variable
```

## Menjalankan Secara Lokal

Prasyarat: Node.js 18 atau lebih baru dan PostgreSQL.

```bash
# 1. Install dependency
npm install

# 2. Siapkan environment variable
cp .env

# 3. Membuat database kosong di PostgreSQL
psql -U postgres -c "CREATE DATABASE portal_berita;"

# 4. Membuat akun Admin pertama (dari ADMIN_* di .env)
npm run seed

# 5. Menjalankan (mode development)
npm run dev
```

Server: http://localhost:3000, Swagger: http://localhost:3000/api-docs.
Tabel dibuat otomatis dari model saat request ke `/api` pertama kali masuk.

| Perintah | Fungsi |
|----------|--------|
| `npm run dev` | Menjalankan server dengan nodemon |
| `npm start` | Menjalankan server (produksi) |
| `npm run seed` | Membuat akun Admin pertama dari `ADMIN_*` di `.env` |
| `npm run db:sync` | Membuat tabel di database yang ditunjuk `.env` (dipakai untuk Supabase) |
| `npm test` | Menjalankan tes otomatis |
| `npx sequelize-cli db:create` | (Opsional) Membuat database kosong sesuai `.env` |

## Environment Variable

| Variabel | Keterangan |
|----------|------------|
| `PORT` | Port server (default 3000) |
| `NODE_ENV` | `development` atau `production` |
| `POSTGRES_URL` | (Opsional) Satu alamat koneksi lengkap, mis. dari Supabase. Jika terisi, `DB_*` tidak dipakai |
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` | Koneksi PostgreSQL |
| `DB_SSL` | `true` untuk cloud database yang mewajibkan SSL (Supabase) |
| `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` | Secret penanda tangan JWT (dua nilai berbeda) |
| `JWT_ACCESS_EXPIRES_IN`, `JWT_REFRESH_EXPIRES_IN` | Masa berlaku token (default 15m dan 7d) |
| `ADMIN_NAMA`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Akun Admin pertama untuk `npm run seed` |
| `SUPABASE_URL`, `SUPABASE_SERVICE_KEY`, `SUPABASE_BUCKET` | (Opsional) Supabase Storage untuk thumbnail. Kosong = simpan di `uploads/` |
| `TEST_DB_NAME` | Database khusus tes, harus berakhiran `_test` |