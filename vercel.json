const test = require('node:test');
const assert = require('node:assert/strict');
const { buatSlug } = require('../utils/slug');
const { ambilPaging, buatMeta, escapeLike } = require('../utils/paginasi');
const { simpanGambar, hapusGambar, deteksiTipe } = require('../utils/storage');

const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(16)]);

test('buatSlug mengubah judul menjadi slug yang rapi', () => {
  assert.equal(buatSlug('Banjir di Cilacap!'), 'banjir-di-cilacap');
  assert.equal(buatSlug('  Café   Résumé  '), 'cafe-resume');
  assert.equal(buatSlug('###'), 'item');
  assert.equal(buatSlug('a'.repeat(300)).length, 100);
});

test('paginasi: default, offset, meta, dan escape karakter LIKE', () => {
  assert.deepEqual(ambilPaging({}), { page: 1, limit: 10, offset: 0 });
  assert.deepEqual(ambilPaging({ page: '3', limit: '5' }), { page: 3, limit: 5, offset: 10 });
  assert.deepEqual(buatMeta(2, 10, 25), { page: 2, limit: 10, total: 25, totalPages: 3 });
  assert.equal(escapeLike('100%_\\'), '100\\%\\_\\\\');
});

test('deteksiTipe membaca isi file, bukan nama atau Content-Type', () => {
  assert.equal(deteksiTipe(PNG).ext, '.png');
  assert.equal(deteksiTipe(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0])).ext, '.jpg');
  const webp = Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WEBP')]);
  assert.equal(deteksiTipe(webp).ext, '.webp');
  assert.equal(deteksiTipe(Buffer.from('%PDF-1.4')), null);
  assert.equal(deteksiTipe(Buffer.alloc(0)), null);
});

test('Supabase Storage: unggah dan hapus memakai request yang benar', async () => {
  const lama = { fetch: global.fetch, env: { ...process.env } };
  Object.assign(process.env, { SUPABASE_URL: 'https://abc.supabase.co/', SUPABASE_SERVICE_KEY: 'kunci-rahasia', SUPABASE_BUCKET: 'thumbnail' });
  const panggilan = [];
  global.fetch = async (url, opsi) => {
    panggilan.push({ url, ...opsi });
    return { ok: true, status: 200 };
  };
  try {
    const url = await simpanGambar({ buffer: PNG, mimetype: 'image/png' });
    assert.match(url, /^https:\/\/abc\.supabase\.co\/storage\/v1\/object\/public\/thumbnail\/[0-9a-f-]+\.png$/);
    const unggah = panggilan[0];
    assert.equal(unggah.method, 'POST');
    assert.match(unggah.url, /^https:\/\/abc\.supabase\.co\/storage\/v1\/object\/thumbnail\/[0-9a-f-]+\.png$/);
    assert.equal(unggah.headers.Authorization, 'Bearer kunci-rahasia');
    assert.equal(unggah.headers['Content-Type'], 'image/png');

    await hapusGambar(url);
    const hapus = panggilan[1];
    assert.equal(hapus.method, 'DELETE');
    assert.equal(hapus.url, url.replace('/object/public/', '/object/'));

    global.fetch = async () => ({ ok: false, status: 500 });
    await assert.rejects(simpanGambar({ buffer: PNG, mimetype: 'image/png' }), (e) => e.status === 502);
  } finally {
    global.fetch = lama.fetch;
    ['SUPABASE_URL', 'SUPABASE_SERVICE_KEY', 'SUPABASE_BUCKET'].forEach((k) => delete process.env[k]);
    Object.assign(process.env, Object.fromEntries(Object.entries(lama.env).filter(([k]) => k.startsWith('SUPABASE_'))));
  }
});

test('simpanGambar menolak file palsu, dan di Vercel tanpa Supabase memberi 503', async () => {
  await assert.rejects(simpanGambar({ buffer: Buffer.from('bukan gambar'), mimetype: 'image/png' }), (e) => e.status === 400);
  const vercel = process.env.VERCEL;
  process.env.VERCEL = '1';
  try {
    await assert.rejects(simpanGambar({ buffer: PNG, mimetype: 'image/png' }), (e) => e.status === 503);
  } finally {
    if (vercel === undefined) delete process.env.VERCEL; else process.env.VERCEL = vercel;
  }
});

test('hapusGambar aman terhadap path traversal dan nilai kosong', async () => {
  await hapusGambar(null);
  await hapusGambar('/uploads/../../etc/passwd');
});
