require('dotenv').config({ quiet: true });
const crypto = require('crypto');
const jwt = require('jsonwebtoken');

const ALGORITHM = 'HS256';

const ambilSecret = (nama) => {
  const nilai = process.env[nama];
  if (!nilai) throw new Error(`Variabel ${nama} belum diisi di file .env`);
  return nilai;
};

const generateAccessToken = (pengguna) =>
  jwt.sign({ id: pengguna.id }, ambilSecret('JWT_ACCESS_SECRET'), {
    algorithm: ALGORITHM,
    expiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
  });

const generateRefreshToken = (pengguna) =>
  jwt.sign({ id: pengguna.id }, ambilSecret('JWT_REFRESH_SECRET'), {
    algorithm: ALGORITHM,
    expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
    jwtid: crypto.randomUUID(),
  });

const verifyAccessToken = (token) =>
  jwt.verify(token, ambilSecret('JWT_ACCESS_SECRET'), { algorithms: [ALGORITHM] });

const verifyRefreshToken = (token) =>
  jwt.verify(token, ambilSecret('JWT_REFRESH_SECRET'), { algorithms: [ALGORITHM] });

const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

module.exports = {
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  hashToken,
};
