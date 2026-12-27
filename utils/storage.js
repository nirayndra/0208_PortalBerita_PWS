const fs = require('fs/promises');
const path = require('path');
const crypto = require('crypto');
const AppError = require('./apperror');

const FOLDER_UPLOAD = path.join(__dirname, '..', 'uploads');

const supabase = () => {
  const { SUPABASE_URL, SUPABASE_SERVICE_KEY, SUPABASE_BUCKET } = process.env;
  if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY || !SUPABASE_BUCKET) return null;
  return { url: SUPABASE_URL.replace(/\/+$/, ''), key: SUPABASE_SERVICE_KEY, bucket: SUPABASE_BUCKET };
};

const deteksiTipe = (buf) => {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { ext: '.jpg', mime: 'image/jpeg' };
  }
  if (buf.length >= 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return { ext: '.png', mime: 'image/png' };
  }
  if (buf.length >= 12 && buf.subarray(0, 4).toString() === 'RIFF' && buf.subarray(8, 12).toString() === 'WEBP') {
    return { ext: '.webp', mime: 'image/webp' };
  }
  return null;
};

const simpanGambar = async (file) => {
  const tipe = deteksiTipe(file.buffer);
  if (!tipe) throw new AppError('Isi file bukan gambar JPEG, PNG, atau WEBP yang valid', 400);

  const nama = `${crypto.randomUUID()}${tipe.ext}`;
  const sb = supabase();

  if (sb) {
    const res = await fetch(`${sb.url}/storage/v1/object/${sb.bucket}/${nama}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${sb.key}`, 'Content-Type': tipe.mime },
      body: file.buffer,
    });
    if (!res.ok) throw new AppError('Gagal mengunggah gambar ke penyimpanan', 502);
    return `${sb.url}/storage/v1/object/public/${sb.bucket}/${nama}`;
  }

  if (process.env.VERCEL) {
    throw new AppError('Penyimpanan gambar belum dikonfigurasi (isi SUPABASE_* di environment)', 503);
  }
  await fs.mkdir(FOLDER_UPLOAD, { recursive: true });
  await fs.writeFile(path.join(FOLDER_UPLOAD, nama), file.buffer);
  return `/uploads/${nama}`;
};

const hapusGambar = async (url) => {
  if (!url) return;
  try {
    const sb = supabase();
    if (url.startsWith('/uploads/')) {
      await fs.unlink(path.join(FOLDER_UPLOAD, path.basename(url)));
    } else if (sb && url.startsWith(`${sb.url}/storage/v1/object/public/${sb.bucket}/`)) {
      await fetch(`${sb.url}/storage/v1/object/${sb.bucket}/${path.basename(url)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${sb.key}` },
      });
    }
  } catch (err) {
    console.error('Gagal menghapus gambar lama:', err.message);
  }
};

module.exports = { simpanGambar, hapusGambar, deteksiTipe };
