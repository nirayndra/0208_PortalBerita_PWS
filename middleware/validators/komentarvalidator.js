const { body, query } = require('express-validator');
const { idParam, validasiPaging, validasiCari } = require('./commonvalidator');

const aturanIsi = body('isi')
  .isString().withMessage('Isi komentar wajib diisi').bail()
  .trim()
  .notEmpty().withMessage('Isi komentar wajib diisi').bail()
  .isLength({ max: 1000 }).withMessage('Isi komentar maksimal 1000 karakter');

module.exports = {
  validasiDaftarArtikel: [idParam('artikelId'), ...validasiPaging, validasiCari],
  validasiBuat: [idParam('artikelId'), aturanIsi],
  validasiUbah: [idParam('id'), aturanIsi],
  validasiId: [idParam('id')],
  validasiModerasi: [
    ...validasiPaging,
    validasiCari,
    query('artikel_id').optional().isInt({ min: 1 }).withMessage('artikel_id harus angka bulat positif'),
    query('pengguna_id').optional().isInt({ min: 1 }).withMessage('pengguna_id harus angka bulat positif'),
  ],
};
