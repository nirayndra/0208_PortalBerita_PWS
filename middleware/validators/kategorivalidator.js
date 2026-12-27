const { body } = require('express-validator');
const { idParam, validasiPaging, validasiCari } = require('./commonvalidator');

const aturanNama = body('nama')
  .isString().withMessage('Nama kategori wajib diisi').bail()
  .trim()
  .notEmpty().withMessage('Nama kategori wajib diisi').bail()
  .isLength({ max: 100 }).withMessage('Nama kategori maksimal 100 karakter');

module.exports = {
  validasiDaftar: [...validasiPaging, validasiCari],
  validasiId: [idParam('id')],
  validasiBuat: [aturanNama],
  validasiUbah: [idParam('id'), aturanNama],
};
