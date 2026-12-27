const { Pengguna } = require('../models');
const { verifyAccessToken } = require('../utils/jwt');
const AppError = require('../utils/apperror');

const ambilToken = (req) => {
  const header = req.headers.authorization;
  if (!header) return null;
  const [skema, token] = header.split(' ');
  if (skema !== 'Bearer' || !token) {
    throw new AppError('Format header salah. Gunakan: Authorization: Bearer <token>', 401);
  }
  return token;
};

const muatPengguna = async (token) => {
  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      throw new AppError('Access token sudah kedaluwarsa. Gunakan refresh token', 401);
    }
    throw new AppError('Access token tidak valid', 401);
  }
  const pengguna = await Pengguna.findByPk(payload.id);
  if (!pengguna) throw new AppError('Akun tidak ditemukan', 401);
  return pengguna;
};

const auth = async (req, res, next) => {
  try {
    const token = ambilToken(req);
    if (!token) throw new AppError('Anda harus login terlebih dahulu', 401);
    req.pengguna = await muatPengguna(token);
    next();
  } catch (err) {
    next(err);
  }
};

const authOpsional = async (req, res, next) => {
  try {
    const token = ambilToken(req);
    if (token) req.pengguna = await muatPengguna(token);
    next();
  } catch (err) {
    next(err);
  }
};

module.exports = { auth, authOpsional };
