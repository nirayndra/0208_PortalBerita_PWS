require('dotenv').config({ quiet: true });
const bcrypt = require('bcrypt');
const { sequelize, Pengguna } = require('../models');

const seedAdmin = async () => {
  const nama = process.env.ADMIN_NAMA || 'Administrator';
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;

  if (!email || !password) {
    throw new Error('ADMIN_EMAIL dan ADMIN_PASSWORD wajib diisi di file .env');
  }
  if (password.length < 8) {
    throw new Error('ADMIN_PASSWORD minimal 8 karakter');
  }

  await sequelize.authenticate();
  await sequelize.sync();

  const sudahAda = await Pengguna.findOne({ where: { email } });
  if (sudahAda) {
    console.log(`Akun ${email} sudah ada (role: ${sudahAda.role}). Tidak ada yang diubah.`);
    return;
  }

  const hash = await bcrypt.hash(password, 10);
  await Pengguna.create({ nama, email, password: hash, role: 'admin' });
  console.log(`Akun Admin berhasil dibuat: ${email}`);
};

seedAdmin()
  .catch((err) => {
    console.error('Seeder gagal:', err.message);
    process.exitCode = 1;
  })
  .finally(() => sequelize.close());
