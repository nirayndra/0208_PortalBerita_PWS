const { body, query } = require('express-validator');
const { idParam, validasiPaging, validasiCari } = require('./commonvalidator');

const nama = (wajib) => {
  const r = body('nama');
  return (wajib ? r : r.optional())
    .isString().withMessage('Nama wajib diisi').bail()
    .trim()
    .notEmpty().withMessage('Nama tidak boleh kosong').bail()
    .isLength({ max: 100 }).withMessage('Nama maksimal 100 karakter');
};

const email = (wajib) => {
  const r = body('email');
  return (wajib ? r : r.optional())
    .isString().withMessage('Email wajib diisi').bail()
    .trim()
    .toLowerCase()
    .isEmail().withMessage('Format email tidak valid')
    .isLength({ max: 150 }).withMessage('Email maksimal 150 karakter');
};

const password = (wajib) => {
  const r = body('password');
  return (wajib ? r : r.optional())
    .isString().withMessage('Password wajib diisi').bail()
    .isLength({ min: 8, max: 72 }).withMessage('Password harus 8 sampai 72 karakter');
};

const role = (wajib) => {
  const r = body('role');
  return (wajib ? r : r.optional()).isIn(['admin', 'reader']).withMessage('role harus admin atau reader');
};

module.exports = {
  validasiDaftar: [
    ...validasiPaging,
    validasiCari,
    query('role').optional().isIn(['admin', 'reader']).withMessage('role harus admin atau reader'),
  ],
  validasiId: [idParam('id')],
  validasiBuat: [nama(true), email(true), password(true), role(true)],
  validasiUbah: [idParam('id'), nama(false), email(false), password(false), role(false)],
};
