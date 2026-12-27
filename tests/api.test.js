require('dotenv').config({ quiet: true });
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const NAMA_DB = process.env.TEST_DB_NAME;
const AMAN = Boolean(NAMA_DB && NAMA_DB.endsWith('_test'));
const { describe, it, before, after } = test;

if (!AMAN) {
  describe('API (dilewati)', { skip: 'Isi TEST_DB_NAME (berakhiran _test) di .env untuk menjalankan tes integrasi' }, () => {
    it('dilewati', () => {});
  });
} else {
  process.env.DB_NAME = NAMA_DB;
  process.env.NODE_ENV = 'test';
  process.env.JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || 'rahasia-access-untuk-tes';
  process.env.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'rahasia-refresh-untuk-tes';
  process.env.ADMIN_NAMA = 'Admin Tes';
  process.env.ADMIN_EMAIL = 'admin@tes.com';
  process.env.ADMIN_PASSWORD = 'passwordadmin1';
  delete process.env.SUPABASE_URL;
  delete process.env.VERCEL;

  const { sequelize, Pengguna, Artikel, Komentar, Kategori } = require('../models');
  const app = require('../index');
  const { hashToken } = require('../utils/jwt');

  const FOLDER_UPLOAD = path.join(__dirname, '..', 'uploads');
  const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(64, 1)]);
  const JPG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(64, 2)]);

  let server;
  let base;
  const S = {};

  const api = async (method, url, { body, token, form } = {}) => {
    const headers = {};
    if (token) headers.authorization = `Bearer ${token}`;
    let payload;
    if (form) payload = form;
    else if (body !== undefined) {
      headers['content-type'] = 'application/json';
      payload = typeof body === 'string' ? body : JSON.stringify(body);
    }
    const res = await fetch(base + url, { method, headers, body: payload });
    const jenis = res.headers.get('content-type') || '';
    const data = jenis.includes('json') ? await res.json() : null;
    return { status: res.status, body: data, res };
  };

  const bentukForm = (field, berkas) => {
    const f = new FormData();
    Object.entries(field).forEach(([k, v]) => (Array.isArray(v) ? v.forEach((x) => f.append(k, String(x))) : f.append(k, String(v))));
    if (berkas) f.append('thumbnail', new Blob([berkas.isi], { type: berkas.tipe }), berkas.nama);
    return f;
  };

  const hariIni = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());
  const tgl = (offset) => {
    const d = new Date(`${hariIni()}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() + offset);
    return d.toISOString().slice(0, 10);
  };
  const jumlahFile = () => (fs.existsSync(FOLDER_UPLOAD) ? fs.readdirSync(FOLDER_UPLOAD).filter((f) => f !== '.gitkeep').length : 0);
  const namaFile = (url) => path.basename(url);

  const daftarDanLogin = async (nama, email, password = 'rahasia123') => {
    await api('POST', '/api/auth/register', { body: { nama, email, password } });
    const r = await api('POST', '/api/auth/login', { body: { email, password } });
    return { token: r.body.data.access_token, refresh: r.body.data.refresh_token, id: r.body.data.pengguna.id };
  };

  before(async () => {
    await sequelize.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');
    await sequelize.sync();
    fs.mkdirSync(FOLDER_UPLOAD, { recursive: true });
    S.fileAwal = jumlahFile();
    server = app.listen(0);
    base = `http://127.0.0.1:${server.address().port}`;
  });

  after(async () => {
    server.close();
    if (fs.existsSync(FOLDER_UPLOAD)) {
      fs.readdirSync(FOLDER_UPLOAD).filter((f) => f !== '.gitkeep').forEach((f) => fs.unlinkSync(path.join(FOLDER_UPLOAD, f)));
    }
    await sequelize.close();
  });

  describe('Seeder dan autentikasi', () => {
    it('seeder membuat admin, dan aman dijalankan dua kali', () => {
      const a = execFileSync('node', ['seeders/seedadmin.js'], { env: process.env, cwd: path.join(__dirname, '..') }).toString();
      assert.match(a, /berhasil dibuat/);
      const b = execFileSync('node', ['seeders/seedadmin.js'], { env: process.env, cwd: path.join(__dirname, '..') }).toString();
      assert.match(b, /sudah ada/);
    });

    it('login admin', async () => {
      const r = await api('POST', '/api/auth/login', { body: { email: 'admin@tes.com', password: 'passwordadmin1' } });
      assert.equal(r.status, 200);
      assert.equal(r.body.data.pengguna.role, 'admin');
      S.admin = { token: r.body.data.access_token, id: r.body.data.pengguna.id };
    });

    it('register: role dipaksa reader walau client mengirim role admin', async () => {
      const r = await api('POST', '/api/auth/register', { body: { nama: 'Jahat', email: 'jahat@tes.com', password: 'rahasia123', role: 'admin' } });
      assert.equal(r.status, 201);
      assert.equal(r.body.data.role, 'reader');
      assert.ok(!('password' in r.body.data));
    });

    it('register: email duplikat 409, password pendek 400, tanpa body 400', async () => {
      assert.equal((await api('POST', '/api/auth/register', { body: { nama: 'X', email: 'JAHAT@tes.com', password: 'rahasia123' } })).status, 409);
      assert.equal((await api('POST', '/api/auth/register', { body: { nama: 'X', email: 'x@tes.com', password: '1234567' } })).status, 400);
      assert.equal((await api('POST', '/api/auth/register')).status, 400);
    });

    it('login: salah password dan email tak dikenal sama-sama 401 dengan pesan sama', async () => {
      const a = await api('POST', '/api/auth/login', { body: { email: 'jahat@tes.com', password: 'salahsalah' } });
      const b = await api('POST', '/api/auth/login', { body: { email: 'tidakada@tes.com', password: 'salahsalah' } });
      assert.equal(a.status, 401);
      assert.equal(a.body.message, b.body.message);
    });

    it('refresh token berputar, token lama yang dipakai ulang mencabut sesi', async () => {
      const u = await daftarDanLogin('Rotasi', 'rotasi@tes.com');
      const r1 = await api('POST', '/api/auth/refresh', { body: { refresh_token: u.refresh } });
      assert.equal(r1.status, 200);
      assert.notEqual(r1.body.data.refresh_token, u.refresh);
      assert.equal((await api('POST', '/api/auth/refresh', { body: { refresh_token: u.refresh } })).status, 401);
      assert.equal((await api('POST', '/api/auth/refresh', { body: { refresh_token: r1.body.data.refresh_token } })).status, 401);
    });

    it('DB hanya menyimpan hash refresh token; logout mencabutnya', async () => {
      const u = await daftarDanLogin('Logout', 'logout@tes.com');
      const baris = await Pengguna.unscoped().findByPk(u.id);
      assert.equal(baris.refresh_token, hashToken(u.refresh));
      assert.equal((await api('POST', '/api/auth/logout', { token: u.token })).status, 200);
      assert.equal((await api('POST', '/api/auth/refresh', { body: { refresh_token: u.refresh } })).status, 401);
    });

    it('/me butuh token yang valid', async () => {
      assert.equal((await api('GET', '/api/auth/me')).status, 401);
      assert.equal((await api('GET', '/api/auth/me', { token: S.admin.token })).status, 200);
    });

    it('login reader dipakai di tes berikutnya', async () => {
      S.reader = await daftarDanLogin('Reader Satu', 'reader1@tes.com');
      S.reader2 = await daftarDanLogin('Reader Dua', 'reader2@tes.com');
      assert.ok(S.reader.token && S.reader2.token);
    });
  });

  describe('Kategori', () => {
    it('publik boleh melihat daftar (awalnya kosong)', async () => {
      const r = await api('GET', '/api/kategori');
      assert.equal(r.status, 200);
      assert.equal(r.body.meta.total, 0);
    });

    it('hanya admin yang boleh menambah: tanpa token 401, reader 403', async () => {
      assert.equal((await api('POST', '/api/kategori', { body: { nama: 'X' } })).status, 401);
      assert.equal((await api('POST', '/api/kategori', { body: { nama: 'X' }, token: S.reader.token })).status, 403);
    });

    it('admin menambah kategori, slug dibuat otomatis', async () => {
      const a = await api('POST', '/api/kategori', { body: { nama: 'Kesehatan' }, token: S.admin.token });
      assert.equal(a.status, 201);
      assert.equal(a.body.data.slug, 'kesehatan');
      S.kat1 = a.body.data.id;
      const b = await api('POST', '/api/kategori', { body: { nama: 'Pendidikan & Budaya!' }, token: S.admin.token });
      assert.equal(b.body.data.slug, 'pendidikan-budaya');
      S.kat2 = b.body.data.id;
      const c = await api('POST', '/api/kategori', { body: { nama: 'Pemerintahan' }, token: S.admin.token });
      S.kat3 = c.body.data.id;
    });

    it('nama sama (beda huruf besar/kecil) ditolak 409; nama kosong atau terlalu panjang 400', async () => {
      assert.equal((await api('POST', '/api/kategori', { body: { nama: 'kesehatan' }, token: S.admin.token })).status, 409);
      assert.equal((await api('POST', '/api/kategori', { body: { nama: '   ' }, token: S.admin.token })).status, 400);
      assert.equal((await api('POST', '/api/kategori', { body: { nama: 'a'.repeat(101) }, token: S.admin.token })).status, 400);
    });

    it('detail: id tak valid 400, tak ada 404', async () => {
      assert.equal((await api('GET', `/api/kategori/${S.kat1}`)).status, 200);
      assert.equal((await api('GET', '/api/kategori/abc')).status, 400);
      assert.equal((await api('GET', '/api/kategori/99999')).status, 404);
    });

    it('pencarian dan paginasi', async () => {
      assert.equal((await api('GET', '/api/kategori?q=kesehat')).body.data.length, 1);
      assert.equal((await api('GET', '/api/kategori?q=%25')).body.data.length, 0, 'karakter % dibaca apa adanya');
      const p = await api('GET', '/api/kategori?limit=2&page=2');
      assert.equal(p.body.data.length, 1);
      assert.equal(p.body.meta.totalPages, 2);
      assert.equal((await api('GET', '/api/kategori?limit=0')).status, 400);
      assert.equal((await api('GET', '/api/kategori?limit=101')).status, 400);
      assert.equal((await api('GET', '/api/kategori?page=0')).status, 400);
    });

    it('ubah nama memperbarui slug; nama yang sama tidak error', async () => {
      const a = await api('PUT', `/api/kategori/${S.kat3}`, { body: { nama: 'Pemerintah Daerah' }, token: S.admin.token });
      assert.equal(a.status, 200);
      assert.equal(a.body.data.slug, 'pemerintah-daerah');
      assert.equal((await api('PUT', `/api/kategori/${S.kat3}`, { body: { nama: 'Pemerintah Daerah' }, token: S.admin.token })).status, 200);
      assert.equal((await api('PUT', `/api/kategori/${S.kat3}`, { body: { nama: 'Kesehatan' }, token: S.admin.token })).status, 409);
      assert.equal((await api('PUT', '/api/kategori/99999', { body: { nama: 'Z' }, token: S.admin.token })).status, 404);
    });
  });

  describe('Artikel', () => {
    it('admin membuat artikel dengan dua kategori (M:N) dan status published', async () => {
      const r = await api('POST', '/api/artikel', {
        token: S.admin.token,
        body: { judul: 'Beasiswa Desa Dibuka', isi: 'Pendaftaran beasiswa desa dibuka mulai hari ini.', tag_lokasi: 'Kec. Sleman', status: 'published', kategori_id: [S.kat1, S.kat2] },
      });
      assert.equal(r.status, 201);
      assert.equal(r.body.data.slug, 'beasiswa-desa-dibuka');
      assert.equal(r.body.data.kategori.length, 2);
      assert.deepEqual(Object.keys(r.body.data.penulis).sort(), ['id', 'nama']);
      S.art1 = r.body.data.id;
    });

    it('judul sama menghasilkan slug berbeda (-2); status default draft', async () => {
      const r = await api('POST', '/api/artikel', { token: S.admin.token, body: { judul: 'Beasiswa Desa Dibuka', isi: 'Isi kedua', kategori_id: [S.kat1] } });
      assert.equal(r.status, 201);
      assert.equal(r.body.data.slug, 'beasiswa-desa-dibuka-2');
      assert.equal(r.body.data.status, 'draft');
      S.artDraft = r.body.data.id;
    });

    it('validasi: tanpa kategori, kategori tak ada, kategori bukan angka, judul kosong', async () => {
      const dasar = { judul: 'J', isi: 'I' };
      assert.equal((await api('POST', '/api/artikel', { token: S.admin.token, body: dasar })).status, 400);
      assert.equal((await api('POST', '/api/artikel', { token: S.admin.token, body: { ...dasar, kategori_id: [99999] } })).status, 400);
      assert.equal((await api('POST', '/api/artikel', { token: S.admin.token, body: { ...dasar, kategori_id: ['abc'] } })).status, 400);
      assert.equal((await api('POST', '/api/artikel', { token: S.admin.token, body: { ...dasar, judul: '', kategori_id: [S.kat1] } })).status, 400);
      assert.equal((await api('POST', '/api/artikel', { token: S.admin.token, body: { ...dasar, status: 'rahasia', kategori_id: [S.kat1] } })).status, 400);
    });

    it('reader dan tanpa token tidak boleh membuat artikel', async () => {
      const body = { judul: 'J', isi: 'I', kategori_id: [S.kat1] };
      assert.equal((await api('POST', '/api/artikel', { token: S.reader.token, body })).status, 403);
      assert.equal((await api('POST', '/api/artikel', { body })).status, 401);
    });

    it('upload thumbnail (multipart): file tersimpan dan bisa diakses lewat /uploads', async () => {
      const form = bentukForm({ judul: 'Berita Bergambar', isi: 'Ada gambarnya.', status: 'published', kategori_id: [S.kat2, S.kat3] }, { isi: PNG, tipe: 'image/png', nama: 'foto.png' });
      const r = await api('POST', '/api/artikel', { token: S.admin.token, form });
      assert.equal(r.status, 201);
      assert.match(r.body.data.url_thumbnail, /^\/uploads\/[0-9a-f-]+\.png$/);
      assert.equal(r.body.data.kategori.length, 2);
      assert.ok(fs.existsSync(path.join(FOLDER_UPLOAD, namaFile(r.body.data.url_thumbnail))));
      const g = await fetch(base + r.body.data.url_thumbnail);
      assert.equal(g.status, 200);
      assert.match(g.headers.get('content-type'), /image\/png/);
      S.artGambar = r.body.data;
    });

    it('upload ditolak: bukan gambar sungguhan, tipe salah, terlalu besar; tidak ada file yatim', async () => {
      const sebelum = jumlahFile();
      const dasar = { judul: 'Palsu', isi: 'x', kategori_id: [S.kat1] };
      const palsu = await api('POST', '/api/artikel', { token: S.admin.token, form: bentukForm(dasar, { isi: Buffer.from('%PDF-1.4 bukan gambar'), tipe: 'image/png', nama: 'a.png' }) });
      assert.equal(palsu.status, 400);
      const tipe = await api('POST', '/api/artikel', { token: S.admin.token, form: bentukForm(dasar, { isi: Buffer.from('hai'), tipe: 'text/plain', nama: 'a.txt' }) });
      assert.equal(tipe.status, 400);
      const besar = await api('POST', '/api/artikel', { token: S.admin.token, form: bentukForm(dasar, { isi: Buffer.concat([PNG, Buffer.alloc(3 * 1024 * 1024)]), tipe: 'image/png', nama: 'b.png' }) });
      assert.equal(besar.status, 400);
      assert.match(besar.body.message, /2 MB/);
      const invalid = await api('POST', '/api/artikel', { token: S.admin.token, form: bentukForm({ ...dasar, judul: '' }, { isi: PNG, tipe: 'image/png', nama: 'c.png' }) });
      assert.equal(invalid.status, 400);
      assert.equal(jumlahFile(), sebelum, 'file gagal tidak boleh tersimpan');
    });

    it('publik hanya melihat published; admin melihat semuanya dan bisa memfilter status', async () => {
      const publik = await api('GET', '/api/artikel');
      assert.equal(publik.status, 200);
      assert.ok(publik.body.data.every((a) => a.status === 'published'));
      assert.ok(!publik.body.data.some((a) => a.id === S.artDraft));
      assert.ok((await api('GET', '/api/artikel?status=draft')).body.data.every((x) => x.status === 'published'), 'publik tidak bisa memaksa melihat draft');
      const admin = await api('GET', '/api/artikel', { token: S.admin.token });
      assert.ok(admin.body.data.some((a) => a.id === S.artDraft));
      const draf = await api('GET', '/api/artikel?status=draft', { token: S.admin.token });
      assert.ok(draf.body.data.length >= 1 && draf.body.data.every((a) => a.status === 'draft'));
      assert.equal((await api('GET', '/api/artikel?status=ngawur')).status, 400);
    });

    it('daftar berisi ringkasan (bukan isi penuh) dan total dihitung per artikel, bukan per baris join', async () => {
      const r = await api('GET', '/api/artikel', { token: S.admin.token });
      assert.ok(r.body.data.every((a) => !('isi' in a) && typeof a.ringkasan === 'string' && a.ringkasan.length <= 200));
      assert.equal(r.body.meta.total, await Artikel.count());
    });

    it('filter kategori: hanya artikel terkait, dan tiap artikel tetap menampilkan SEMUA kategorinya', async () => {
      const r = await api('GET', '/api/artikel?kategori=pendidikan-budaya');
      const ids = r.body.data.map((a) => a.id).sort();
      assert.deepEqual(ids, [S.art1, S.artGambar.id].sort());
      const a1 = r.body.data.find((a) => a.id === S.art1);
      assert.equal(a1.kategori.length, 2, 'kategori lain milik artikel tidak boleh hilang');
      assert.equal((await api('GET', '/api/artikel?kategori=tidak-ada')).body.data.length, 0);
    });

    it('pencarian q (judul dan isi), filter lokasi, paginasi, dan karakter khusus', async () => {
      assert.ok((await api('GET', '/api/artikel?q=beasiswa')).body.data.some((a) => a.id === S.art1));
      assert.ok((await api('GET', '/api/artikel?q=gambarnya')).body.data.some((a) => a.id === S.artGambar.id), 'cari di isi');
      assert.equal((await api('GET', '/api/artikel?q=%25')).body.data.length, 0);
      assert.equal((await api('GET', "/api/artikel?q=';DROP TABLE artikel;--")).status, 200);
      assert.ok(await Artikel.count() > 0, 'tabel masih ada');
      assert.equal((await api('GET', '/api/artikel?tag_lokasi=sleman')).body.data.length, 1);
      const p = await api('GET', '/api/artikel?limit=1&page=2', { token: S.admin.token });
      assert.equal(p.body.data.length, 1);
      assert.ok(p.body.meta.totalPages >= 2);
    });

    it('detail via id dan slug; draft = 404 bagi publik tapi terlihat oleh admin', async () => {
      const a = await api('GET', `/api/artikel/${S.art1}`);
      assert.equal(a.status, 200);
      assert.ok(a.body.data.isi.length > 0);
      assert.equal((await api('GET', '/api/artikel/slug/beasiswa-desa-dibuka')).body.data.id, S.art1);
      assert.equal((await api('GET', `/api/artikel/${S.artDraft}`)).status, 404);
      assert.equal((await api('GET', '/api/artikel/slug/beasiswa-desa-dibuka-2')).status, 404);
      assert.equal((await api('GET', `/api/artikel/${S.artDraft}`, { token: S.admin.token })).status, 200);
      assert.equal((await api('GET', '/api/artikel/abc')).status, 400);
      assert.equal((await api('GET', '/api/artikel/99999')).status, 404);
    });

    it('token rusak pada endpoint publik tetap 401 (agar client tahu harus refresh)', async () => {
      assert.equal((await api('GET', '/api/artikel', { token: 'rusak' })).status, 401);
    });

    it('ubah: judul baru mengganti slug, kategori diganti penuh, terbitkan draft', async () => {
      const r = await api('PUT', `/api/artikel/${S.artDraft}`, { token: S.admin.token, body: { judul: 'Judul Baru Sekali', status: 'published', kategori_id: [S.kat2, S.kat3] } });
      assert.equal(r.status, 200);
      assert.equal(r.body.data.slug, 'judul-baru-sekali');
      assert.deepEqual(r.body.data.kategori.map((k) => k.id).sort(), [S.kat2, S.kat3].sort());
      assert.equal((await api('GET', `/api/artikel/${S.artDraft}`)).status, 200, 'sudah terbit, publik bisa melihat');
    });

    it('ubah: body kosong 400, tidak ada 404, reader 403, kategori kosong 400', async () => {
      assert.equal((await api('PUT', `/api/artikel/${S.art1}`, { token: S.admin.token, body: {} })).status, 400);
      assert.equal((await api('PUT', '/api/artikel/99999', { token: S.admin.token, body: { isi: 'x' } })).status, 404);
      assert.equal((await api('PUT', `/api/artikel/${S.art1}`, { token: S.reader.token, body: { isi: 'x' } })).status, 403);
      assert.equal((await api('PUT', `/api/artikel/${S.art1}`, { token: S.admin.token, body: { kategori_id: [] } })).status, 400);
    });

    it('ganti thumbnail menghapus file lama; hapus_thumbnail=true mengosongkan', async () => {
      const lama = namaFile(S.artGambar.url_thumbnail);
      const ganti = await api('PUT', `/api/artikel/${S.artGambar.id}`, { token: S.admin.token, form: bentukForm({ isi: 'Isi diperbarui.' }, { isi: JPG, tipe: 'image/jpeg', nama: 'baru.jpg' }) });
      assert.equal(ganti.status, 200);
      assert.match(ganti.body.data.url_thumbnail, /\.jpg$/);
      assert.ok(!fs.existsSync(path.join(FOLDER_UPLOAD, lama)), 'file lama terhapus');
      const baru = namaFile(ganti.body.data.url_thumbnail);
      assert.ok(fs.existsSync(path.join(FOLDER_UPLOAD, baru)));
      const hapus = await api('PUT', `/api/artikel/${S.artGambar.id}`, { token: S.admin.token, body: { hapus_thumbnail: true } });
      assert.equal(hapus.body.data.url_thumbnail, null);
      assert.ok(!fs.existsSync(path.join(FOLDER_UPLOAD, baru)));
    });

    it('JSON artikel tidak membocorkan data akun penulis', async () => {
      const semua = JSON.stringify([(await api('GET', '/api/artikel', { token: S.admin.token })).body, (await api('GET', `/api/artikel/${S.art1}`)).body]);
      for (const kata of ['password', 'refresh_token', '$2b$', 'admin@tes.com']) assert.ok(!semua.includes(kata), `bocor: ${kata}`);
    });
  });

  describe('Komentar', () => {
    it('reader menambah komentar; tanpa token 401; isi kosong atau terlalu panjang 400', async () => {
      const r = await api('POST', `/api/artikel/${S.art1}/komentar`, { token: S.reader.token, body: { isi: 'Terima kasih infonya.' } });
      assert.equal(r.status, 201);
      assert.equal(r.body.data.pengguna.nama, 'Reader Satu');
      assert.ok(!JSON.stringify(r.body).includes('reader1@tes.com'));
      S.kom1 = r.body.data.id;
      assert.equal((await api('POST', `/api/artikel/${S.art1}/komentar`, { body: { isi: 'x' } })).status, 401);
      assert.equal((await api('POST', `/api/artikel/${S.art1}/komentar`, { token: S.reader.token, body: { isi: '  ' } })).status, 400);
      assert.equal((await api('POST', `/api/artikel/${S.art1}/komentar`, { token: S.reader.token, body: { isi: 'a'.repeat(1001) } })).status, 400);
    });

    it('artikel draft/tidak ada: reader tidak bisa berkomentar maupun melihat komentarnya', async () => {
      const draft = await Artikel.create({ pengguna_id: S.admin.id, judul: 'Draft Rahasia', slug: 'draft-rahasia', isi: 'x', status: 'draft' });
      S.artDraft2 = draft.id;
      assert.equal((await api('POST', `/api/artikel/${draft.id}/komentar`, { token: S.reader.token, body: { isi: 'x' } })).status, 404);
      assert.equal((await api('GET', `/api/artikel/${draft.id}/komentar`)).status, 404);
      assert.equal((await api('POST', `/api/artikel/${draft.id}/komentar`, { token: S.admin.token, body: { isi: 'catatan admin' } })).status, 201);
      assert.equal((await api('POST', '/api/artikel/99999/komentar', { token: S.reader.token, body: { isi: 'x' } })).status, 404);
    });

    it('daftar komentar per artikel: publik, bisa dicari, ada paginasi', async () => {
      await api('POST', `/api/artikel/${S.art1}/komentar`, { token: S.reader2.token, body: { isi: 'Kapan batas pendaftaran?' } });
      const semua = await api('GET', `/api/artikel/${S.art1}/komentar`);
      assert.equal(semua.status, 200);
      assert.equal(semua.body.meta.total, 2);
      assert.equal((await api('GET', `/api/artikel/${S.art1}/komentar?q=batas`)).body.data.length, 1);
      assert.equal((await api('GET', `/api/artikel/${S.art1}/komentar?limit=1`)).body.data.length, 1);
    });

    it('ubah: hanya pemilik (admin pun tidak boleh mengubah komentar orang lain)', async () => {
      assert.equal((await api('PUT', `/api/komentar/${S.kom1}`, { token: S.reader2.token, body: { isi: 'curang' } })).status, 403);
      assert.equal((await api('PUT', `/api/komentar/${S.kom1}`, { token: S.admin.token, body: { isi: 'curang' } })).status, 403);
      const ok = await api('PUT', `/api/komentar/${S.kom1}`, { token: S.reader.token, body: { isi: 'Sudah diedit.' } });
      assert.equal(ok.status, 200);
      assert.equal(ok.body.data.isi, 'Sudah diedit.');
      assert.equal((await api('PUT', '/api/komentar/99999', { token: S.reader.token, body: { isi: 'x' } })).status, 404);
    });

    it('moderasi: admin melihat dan mencari semua komentar; reader dilarang', async () => {
      assert.equal((await api('GET', '/api/komentar', { token: S.reader.token })).status, 403);
      assert.equal((await api('GET', '/api/komentar')).status, 401);
      const r = await api('GET', '/api/komentar', { token: S.admin.token });
      assert.equal(r.status, 200);
      assert.ok(r.body.data.every((k) => k.artikel && k.pengguna));
      assert.equal((await api('GET', `/api/komentar?artikel_id=${S.art1}`, { token: S.admin.token })).body.meta.total, 2);
      assert.equal((await api('GET', `/api/komentar?pengguna_id=${S.reader2.id}`, { token: S.admin.token })).body.meta.total, 1);
      assert.equal((await api('GET', '/api/komentar?q=diedit', { token: S.admin.token })).body.data.length, 1);
    });

    it('hapus: orang lain 403, pemilik boleh, admin boleh (moderasi)', async () => {
      const k = await api('POST', `/api/artikel/${S.art1}/komentar`, { token: S.reader2.token, body: { isi: 'Untuk dihapus' } });
      assert.equal((await api('DELETE', `/api/komentar/${k.body.data.id}`, { token: S.reader.token })).status, 403);
      assert.equal((await api('DELETE', `/api/komentar/${k.body.data.id}`, { token: S.admin.token })).status, 200);
      assert.equal((await api('DELETE', `/api/komentar/${S.kom1}`, { token: S.reader.token })).status, 200);
      assert.equal((await api('DELETE', `/api/komentar/${S.kom1}`, { token: S.reader.token })).status, 404);
    });
  });

  describe('Pengumuman', () => {
    const buat = (body) => api('POST', '/api/pengumuman', { token: S.admin.token, body });

    it('validasi: reader 403, format tanggal salah 400, berakhir sebelum mulai 400, judul kosong 400', async () => {
      assert.equal((await api('POST', '/api/pengumuman', { token: S.reader.token, body: { judul: 'x', isi: 'y' } })).status, 403);
      assert.equal((await buat({ judul: 'x', isi: 'y', tanggal_mulai: '20-12-2026' })).status, 400);
      assert.equal((await buat({ judul: 'x', isi: 'y', tanggal_mulai: '2026-02-30' })).status, 400);
      assert.equal((await buat({ judul: 'x', isi: 'y', tanggal_mulai: tgl(5), tanggal_berakhir: tgl(1) })).status, 400);
      assert.equal((await buat({ judul: '', isi: 'y' })).status, 400);
    });

    it('membuat empat pengumuman: berlaku, berakhir, belum mulai, tanpa tanggal', async () => {
      S.pBerlaku = (await buat({ judul: 'Libur Kelurahan', isi: 'Tutup sementara', tanggal_mulai: tgl(-1), tanggal_berakhir: tgl(2) })).body.data.id;
      S.pBerakhir = (await buat({ judul: 'Lama Berakhir', isi: 'Sudah lewat', tanggal_mulai: tgl(-10), tanggal_berakhir: tgl(-3) })).body.data.id;
      S.pAkan = (await buat({ judul: 'Akan Datang', isi: 'Minggu depan', tanggal_mulai: tgl(7) })).body.data.id;
      const r = await buat({ judul: 'Selalu Berlaku', isi: 'Tanpa batas' });
      assert.equal(r.status, 201);
      assert.equal(r.body.data.tanggal_mulai, null);
      S.pSelalu = r.body.data.id;
    });

    it('publik hanya melihat yang sedang berlaku (termasuk tanpa tanggal)', async () => {
      const r = await api('GET', '/api/pengumuman');
      const ids = r.body.data.map((p) => p.id).sort((a, b) => a - b);
      assert.deepEqual(ids, [S.pBerlaku, S.pSelalu].sort((a, b) => a - b));
      assert.equal((await api('GET', `/api/pengumuman/${S.pBerlaku}`)).status, 200);
      assert.equal((await api('GET', `/api/pengumuman/${S.pBerakhir}`)).status, 404);
      assert.equal((await api('GET', `/api/pengumuman/${S.pAkan}`)).status, 404);
      assert.equal((await api('GET', '/api/pengumuman?status=berakhir')).body.data.length, 2, 'publik tidak bisa memaksa filter status');
    });

    it('admin melihat semua dan bisa memfilter status, mencari kata kunci', async () => {
      const t = { token: S.admin.token };
      assert.equal((await api('GET', '/api/pengumuman', t)).body.meta.total, 4);
      assert.deepEqual((await api('GET', '/api/pengumuman?status=berakhir', t)).body.data.map((p) => p.id), [S.pBerakhir]);
      assert.deepEqual((await api('GET', '/api/pengumuman?status=belum_mulai', t)).body.data.map((p) => p.id), [S.pAkan]);
      assert.equal((await api('GET', '/api/pengumuman?status=berlaku', t)).body.data.length, 2);
      assert.equal((await api('GET', '/api/pengumuman?q=minggu', t)).body.data.length, 1);
      assert.equal((await api('GET', `/api/pengumuman/${S.pBerakhir}`, t)).status, 200);
      assert.equal((await api('GET', '/api/pengumuman?status=ngawur', t)).status, 400);
    });

    it('ubah: kosongkan tanggal dengan null; urutan tanggal tetap dijaga; body kosong 400', async () => {
      const a = await api('PUT', `/api/pengumuman/${S.pBerakhir}`, { token: S.admin.token, body: { tanggal_berakhir: null } });
      assert.equal(a.status, 200);
      assert.equal(a.body.data.tanggal_berakhir, null);
      assert.equal((await api('GET', `/api/pengumuman/${S.pBerakhir}`)).status, 200, 'kini berlaku untuk publik');
      const b = await api('PUT', `/api/pengumuman/${S.pBerlaku}`, { token: S.admin.token, body: { tanggal_berakhir: tgl(-5) } });
      assert.equal(b.status, 400, 'berakhir sebelum mulai yang sudah tersimpan');
      assert.equal((await api('PUT', `/api/pengumuman/${S.pBerlaku}`, { token: S.admin.token, body: {} })).status, 400);
      assert.equal((await api('PUT', '/api/pengumuman/99999', { token: S.admin.token, body: { judul: 'x' } })).status, 404);
    });

    it('hapus', async () => {
      assert.equal((await api('DELETE', `/api/pengumuman/${S.pAkan}`, { token: S.admin.token })).status, 200);
      assert.equal((await api('DELETE', `/api/pengumuman/${S.pAkan}`, { token: S.admin.token })).status, 404);
      assert.equal((await api('DELETE', `/api/pengumuman/${S.pSelalu}`, { token: S.reader.token })).status, 403);
    });
  });

  describe('Pengguna (khusus admin)', () => {
    it('reader dan tanpa token dilarang', async () => {
      assert.equal((await api('GET', '/api/pengguna', { token: S.reader.token })).status, 403);
      assert.equal((await api('GET', '/api/pengguna')).status, 401);
    });

    it('daftar, cari nama/email, filter role; tanpa data rahasia', async () => {
      const t = { token: S.admin.token };
      const semua = await api('GET', '/api/pengguna', t);
      assert.equal(semua.status, 200);
      const teks = JSON.stringify(semua.body);
      assert.ok(!teks.includes('password') && !teks.includes('refresh_token') && !teks.includes('$2b$'));
      assert.equal((await api('GET', '/api/pengguna?q=reader1', t)).body.data.length, 1);
      assert.ok((await api('GET', '/api/pengguna?role=admin', t)).body.data.every((p) => p.role === 'admin'));
      assert.equal((await api('GET', '/api/pengguna?role=raja', t)).status, 400);
      assert.equal((await api('GET', `/api/pengguna/${S.reader.id}`, t)).body.data.email, 'reader1@tes.com');
      assert.equal((await api('GET', '/api/pengguna/99999', t)).status, 404);
    });

    it('admin membuat akun admin baru; duplikat 409; role/password tidak valid 400', async () => {
      const t = { token: S.admin.token };
      const r = await api('POST', '/api/pengguna', { ...t, body: { nama: 'Redaksi Dua', email: 'Redaksi2@Tes.com', password: 'rahasia123', role: 'admin' } });
      assert.equal(r.status, 201);
      assert.equal(r.body.data.email, 'redaksi2@tes.com');
      S.admin2 = r.body.data.id;
      assert.equal((await api('POST', '/api/pengguna', { ...t, body: { nama: 'X', email: 'redaksi2@tes.com', password: 'rahasia123', role: 'reader' } })).status, 409);
      assert.equal((await api('POST', '/api/pengguna', { ...t, body: { nama: 'X', email: 'x@tes.com', password: 'rahasia123', role: 'raja' } })).status, 400);
      assert.equal((await api('POST', '/api/pengguna', { ...t, body: { nama: 'X', email: 'x@tes.com', password: 'pendek', role: 'reader' } })).status, 400);
      const login = await api('POST', '/api/auth/login', { body: { email: 'redaksi2@tes.com', password: 'rahasia123' } });
      assert.equal(login.body.data.pengguna.role, 'admin');
    });

    it('ubah nama/email; email dipakai orang lain 409; tidak bisa mengubah role akun sendiri', async () => {
      const t = { token: S.admin.token };
      assert.equal((await api('PUT', `/api/pengguna/${S.reader2.id}`, { ...t, body: { nama: 'Reader Dua Baru' } })).body.data.nama, 'Reader Dua Baru');
      assert.equal((await api('PUT', `/api/pengguna/${S.reader2.id}`, { ...t, body: { email: 'reader1@tes.com' } })).status, 409);
      assert.equal((await api('PUT', `/api/pengguna/${S.admin.id}`, { ...t, body: { role: 'reader' } })).status, 403);
      assert.equal((await api('PUT', `/api/pengguna/${S.reader2.id}`, { ...t, body: {} })).status, 400);
    });

    it('ganti password atau role mencabut sesi lama dan password baru berlaku', async () => {
      const t = { token: S.admin.token };
      const u = await daftarDanLogin('Ganti Sandi', 'sandi@tes.com');
      const r = await api('PUT', `/api/pengguna/${u.id}`, { ...t, body: { password: 'sandibaru123' } });
      assert.equal(r.status, 200);
      assert.equal((await api('POST', '/api/auth/refresh', { body: { refresh_token: u.refresh } })).status, 401, 'sesi lama dicabut');
      assert.equal((await api('POST', '/api/auth/login', { body: { email: 'sandi@tes.com', password: 'rahasia123' } })).status, 401);
      assert.equal((await api('POST', '/api/auth/login', { body: { email: 'sandi@tes.com', password: 'sandibaru123' } })).status, 200);
      const naik = await api('PUT', `/api/pengguna/${u.id}`, { ...t, body: { role: 'admin' } });
      assert.equal(naik.body.data.role, 'admin');
    });

    it('hapus: akun sendiri 403; penulis artikel 409; reader biasa boleh dan komentarnya ikut terhapus', async () => {
      const t = { token: S.admin.token };
      assert.equal((await api('DELETE', `/api/pengguna/${S.admin.id}`, t)).status, 403);
      const r = await api('DELETE', `/api/pengguna/${S.admin.id}`, { token: (await api('POST', '/api/auth/login', { body: { email: 'redaksi2@tes.com', password: 'rahasia123' } })).body.data.access_token });
      assert.equal(r.status, 409, 'admin utama masih penulis artikel');
      assert.match(r.body.message, /penulis artikel/);
      const u = await daftarDanLogin('Akan Dihapus', 'hapus@tes.com');
      const k = await api('POST', `/api/artikel/${S.art1}/komentar`, { token: u.token, body: { isi: 'komentar sementara' } });
      assert.equal((await api('DELETE', `/api/pengguna/${u.id}`, t)).status, 200);
      assert.equal(await Komentar.count({ where: { id: k.body.data.id } }), 0);
      assert.equal((await api('GET', '/api/auth/me', { token: u.token })).status, 401, 'token akun terhapus langsung ditolak');
    });
  });

  describe('Integritas dan keamanan umum', () => {
    it('kategori yang masih dipakai artikel tidak bisa dihapus (409), yang bebas bisa', async () => {
      const r = await api('DELETE', `/api/kategori/${S.kat2}`, { token: S.admin.token });
      assert.equal(r.status, 409);
      assert.match(r.body.message, /masih dipakai/);
      const baru = await api('POST', '/api/kategori', { body: { nama: 'Sementara' }, token: S.admin.token });
      assert.equal((await api('DELETE', `/api/kategori/${baru.body.data.id}`, { token: S.admin.token })).status, 200);
    });

    it('hapus artikel: komentar, tautan kategori, dan file thumbnail ikut terhapus; kategori tetap ada', async () => {
      const form = bentukForm({ judul: 'Akan Dihapus', isi: 'x', status: 'published', kategori_id: [S.kat1] }, { isi: PNG, tipe: 'image/png', nama: 'h.png' });
      const a = await api('POST', '/api/artikel', { token: S.admin.token, form });
      const berkas = namaFile(a.body.data.url_thumbnail);
      await api('POST', `/api/artikel/${a.body.data.id}/komentar`, { token: S.reader.token, body: { isi: 'ikut hilang' } });
      assert.equal((await api('DELETE', `/api/artikel/${a.body.data.id}`, { token: S.reader.token })).status, 403);
      assert.equal((await api('DELETE', `/api/artikel/${a.body.data.id}`, { token: S.admin.token })).status, 200);
      assert.equal(await Komentar.count({ where: { artikel_id: a.body.data.id } }), 0);
      const [tautan] = await sequelize.query(`SELECT COUNT(*)::int AS n FROM artikel_kategori WHERE artikel_id = ${a.body.data.id}`);
      assert.equal(tautan[0].n, 0);
      assert.ok(!fs.existsSync(path.join(FOLDER_UPLOAD, berkas)));
      assert.ok(await Kategori.findByPk(S.kat1));
      assert.equal((await api('DELETE', `/api/artikel/${a.body.data.id}`, { token: S.admin.token })).status, 404);
    });

    it('JSON rusak 400, route tak dikenal 404, dokumentasi Swagger tampil', async () => {
      assert.equal((await api('POST', '/api/kategori', { token: S.admin.token, body: '{rusak' })).status, 400);
      assert.equal((await api('GET', '/api/tidak-ada')).status, 404);
      assert.equal((await fetch(`${base}/api-docs`)).status, 200);
      const spec = require('../docs/openapi.json');
      const operasi = Object.values(spec.paths).flatMap((p) => Object.keys(p));
      assert.ok(operasi.length >= 30, `hanya ${operasi.length} operasi terdokumentasi`);
    });

    it('token tanpa akun, atau memakai refresh token sebagai access token, ditolak', async () => {
      assert.equal((await api('GET', '/api/pengguna', { token: S.reader.refresh })).status, 401);
    });
  });
}
