const { param, query } = require('express-validator');

const idParam = (nama = 'id') =>
  param(nama).isInt({ min: 1 }).withMessage(`${nama} harus berupa angka bulat positif`).toInt();

const validasiPaging = [
  query('page').optional().isInt({ min: 1 }).withMessage('page harus angka bulat minimal 1'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('limit harus angka 1 sampai 100'),
];

const validasiCari = query('q')
  .optional()
  .isString().withMessage('q harus berupa teks').bail()
  .trim()
  .isLength({ max: 100 }).withMessage('q maksimal 100 karakter');

module.exports = { idParam, validasiPaging, validasiCari };
