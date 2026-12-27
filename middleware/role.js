const AppError = require('../utils/apperror');

const role = (...roleDiizinkan) => (req, res, next) => {
  if (!req.pengguna) {
    return next(new AppError('Anda harus login terlebih dahulu', 401));
  }
  if (!roleDiizinkan.includes(req.pengguna.role)) {
    return next(new AppError('Anda tidak memiliki akses ke sumber daya ini', 403));
  }
  next();
};

module.exports = role;
