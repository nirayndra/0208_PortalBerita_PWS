const { validationResult } = require('express-validator');

const validate = (req, res, next) => {
  const hasil = validationResult(req);
  if (hasil.isEmpty()) return next();

  res.status(400).json({
    success: false,
    message: 'Validasi data gagal',
    errors: hasil.array().map((e) => ({ field: e.path, message: e.msg })),
  });
};

module.exports = validate;
