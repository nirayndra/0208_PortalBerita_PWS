const bcrypt = require('bcrypt');
const { Pengguna } = require('../models');
const AppError = require('../utils/apperror');
const {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
  hashToken,
} = require('../utils/jwt');

const SALT_ROUNDS = 10;

const HASH_PALSU = bcrypt.hashSync('password-palsu', SALT_ROUNDS);

const buatToken = (pengguna) => ({
  access_token: generateAccessToken(pengguna),
  refresh_token: generateRefreshToken(pengguna),
});

const register = async (req, res) => {
  const { nama, email, password } = req.body;

  const sudahAda = await Pengguna.findOne({ where: { email } });
  if (sudahAda) throw new AppError('Email sudah terdaftar', 409);

  const hash = await bcrypt.hash(password, SALT_ROUNDS);
  const pengguna = await Pengguna.create({ nama, email, password: hash });

  res.status(201).json({
    success: true,
    message: 'Registrasi berhasil. Silakan login',
    data: pengguna,
  });
};

const login = async (req, res) => {
  const { email, password } = req.body;

  const pengguna = await Pengguna.unscoped().findOne({ where: { email } });
  const cocok = await bcrypt.compare(password, pengguna ? pengguna.password : HASH_PALSU);
  if (!pengguna || !cocok) throw new AppError('Email atau password salah', 401);

  const token = buatToken(pengguna);
  await pengguna.update({ refresh_token: hashToken(token.refresh_token) });

  res.json({
    success: true,
    message: 'Login berhasil',
    data: { pengguna, ...token },
  });
};

const refresh = async (req, res) => {
  const tokenLama = req.body.refresh_token;

  let payload;
  try {
    payload = verifyRefreshToken(tokenLama);
  } catch (err) {
    const pesan = err.name === 'TokenExpiredError'
      ? 'Refresh token sudah kedaluwarsa. Silakan login ulang'
      : 'Refresh token tidak valid';
    throw new AppError(pesan, 401);
  }

  const token = buatToken({ id: payload.id });

  const [berubah] = await Pengguna.update(
    { refresh_token: hashToken(token.refresh_token) },
    { where: { id: payload.id, refresh_token: hashToken(tokenLama) } }
  );

  if (berubah === 0) {
    await Pengguna.update({ refresh_token: null }, { where: { id: payload.id } });
    throw new AppError('Refresh token tidak valid. Silakan login ulang', 401);
  }

  res.json({ success: true, message: 'Token berhasil diperbarui', data: token });
};

const logout = async (req, res) => {
  await req.pengguna.update({ refresh_token: null });
  res.json({ success: true, message: 'Logout berhasil' });
};

const saya = async (req, res) => {
  res.json({ success: true, data: req.pengguna });
};

module.exports = { register, login, refresh, logout, saya };
