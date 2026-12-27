const { body, query, param } = require('express-validator');
const { idParam, validasiPaging, validasiCari } = require('./commonvalidator');

const rapikanKategori = (nilai) => {
  if (nilai === undefined) return undefined;
  const daftar = Array.isArray(nilai) ? nilai : String(nilai).split(',');
  return daftar.map((x) => String(x).trim()).filter((x) => x !== '');
};

const cekKategori = (nilai) => {
  if (!Array.isArray(nilai) || nilai.length === 0) {
    throw new Error('Pilih minimal satu kategori');
  }
  if (nilai.length > 10) throw new Error('Maksimal 10 kategori per artikel');
  if (!nilai.every((x) => /^[1-9]\d{0,9}$/.test(x))) {
    throw new Error('kategori_id harus berupa angka bulat positif');
  }
  return true;
};

const kategoriJadiAngka = (nilai) => (Array.isArray(nilai) ? nilai.map(Number) : nilai);

const aturanKategori = (wajib) => {
  let rantai = body('kategori_id').customSanitizer(rapikanKategori);
  rantai = wajib ? rantai : rantai.optional();
  return rantai.custom(cekKategori).customSanitizer(kategoriJadiAngka);
};

const statusArtikel = body('status')
  .optional()
  .isIn(['draft', 'published']).withMessage('status harus draft atau published');

const tagLokasi = body('tag_lokasi')
  .optional({ values: 'null' })
  .isString().withMessage('tag_lokasi harus berupa teks').bail()
  .trim()
  .isLength({ max: 100 }).withMessage('tag_lokasi maksimal 100 karakter');

module.exports = {
  validasiDaftar: [
    ...validasiPaging,
    validasiCari,
    query('status').optional().isIn(['draft', 'published']).withMessage('status harus draft atau published'),
    query('kategori').optional().isString().trim().isLength({ max: 120 }).withMessage('kategori maksimal 120 karakter'),
    query('tag_lokasi').optional().isString().trim().isLength({ max: 100 }).withMessage('tag_lokasi maksimal 100 karakter'),
  ],
  validasiId: [idParam('id')],
  validasiSlug: [
    param('slug').isString().trim().isLength({ min: 1, max: 280 }).withMessage('slug tidak valid'),
  ],
  validasiBuat: [
    body('judul')
      .isString().withMessage('Judul wajib diisi').bail()
      .trim()
      .notEmpty().withMessage('Judul wajib diisi').bail()
      .isLength({ max: 255 }).withMessage('Judul maksimal 255 karakter'),
    body('isi')
      .isString().withMessage('Isi berita wajib diisi').bail()
      .trim()
      .notEmpty().withMessage('Isi berita wajib diisi'),
    tagLokasi,
    statusArtikel,
    aturanKategori(true),
  ],
  validasiUbah: [
    idParam('id'),
    body('judul')
      .optional()
      .isString().withMessage('Judul harus berupa teks').bail()
      .trim()
      .notEmpty().withMessage('Judul tidak boleh kosong').bail()
      .isLength({ max: 255 }).withMessage('Judul maksimal 255 karakter'),
    body('isi')
      .optional()
      .isString().withMessage('Isi berita harus berupa teks').bail()
      .trim()
      .notEmpty().withMessage('Isi berita tidak boleh kosong'),
    tagLokasi,
    statusArtikel,
    body('hapus_thumbnail').optional().isBoolean().withMessage('hapus_thumbnail harus true atau false'),
    aturanKategori(false),
  ],
};
