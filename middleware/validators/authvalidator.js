const { body } = require('express-validator');

const aturanEmail = body('email')
  .isString().withMessage('Email wajib diisi').bail()
  .trim()
  .toLowerCase()
  .notEmpty().withMessage('Email wajib diisi').bail()
  .isEmail().withMessage('Format email tidak valid')
  .isLength({ max: 150 }).withMessage('Email maksimal 150 karakter');

const validasiRegister = [
  body('nama')
    .isString().withMessage('Nama wajib diisi').bail()
    .trim()
    .notEmpty().withMessage('Nama wajib diisi').bail()
    .isLength({ max: 100 }).withMessage('Nama maksimal 100 karakter'),
  aturanEmail,
  body('password')
    .isString().withMessage('Password wajib diisi').bail()
    .isLength({ min: 8, max: 72 }).withMessage('Password harus 8 sampai 72 karakter'),
];

const validasiLogin = [
  aturanEmail,
  body('password').isString().withMessage('Password wajib diisi').bail()
    .notEmpty().withMessage('Password wajib diisi'),
];

const validasiRefresh = [
  body('refresh_token')
    .isString().withMessage('refresh_token wajib diisi').bail()
    .notEmpty().withMessage('refresh_token wajib diisi'),
];

module.exports = { validasiRegister, validasiLogin, validasiRefresh };
