const { body, query } = require('express-validator');
const { idParam, validasiPaging, validasiCari } = require('./commonvalidator');

const aturanTanggal = (nama) =>
  body(nama)
    .optional({ values: 'null' })
    .customSanitizer((v) => (v === '' ? null : v))
    .optional({ values: 'null' })
    .isDate({ format: 'YYYY-MM-DD', strictMode: true })
    .withMessage(`${nama} harus berformat YYYY-MM-DD`);

const urutanTanggal = body('tanggal_berakhir').custom((akhir, { req }) => {
  const mulai = req.body.tanggal_mulai;
  if (mulai && akhir && akhir < mulai) {
    throw new Error('tanggal_berakhir tidak boleh sebelum tanggal_mulai');
  }
  return true;
});

const judul = (wajib) => {
  const r = body('judul');
  return (wajib ? r : r.optional())
    .isString().withMessage('Judul wajib diisi').bail()
    .trim()
    .notEmpty().withMessage('Judul tidak boleh kosong').bail()
    .isLength({ max: 200 }).withMessage('Judul maksimal 200 karakter');
};

const isi = (wajib) => {
  const r = body('isi');
  return (wajib ? r : r.optional())
    .isString().withMessage('Isi pengumuman wajib diisi').bail()
    .trim()
    .notEmpty().withMessage('Isi pengumuman tidak boleh kosong');
};

module.exports = {
  validasiDaftar: [
    ...validasiPaging,
    validasiCari,
    query('status')
      .optional()
      .isIn(['berlaku', 'berakhir', 'belum_mulai'])
      .withMessage('status harus berlaku, berakhir, atau belum_mulai'),
  ],
  validasiId: [idParam('id')],
  validasiBuat: [judul(true), isi(true), aturanTanggal('tanggal_mulai'), aturanTanggal('tanggal_berakhir'), urutanTanggal],
  validasiUbah: [idParam('id'), judul(false), isi(false), aturanTanggal('tanggal_mulai'), aturanTanggal('tanggal_berakhir'), urutanTanggal],
};
