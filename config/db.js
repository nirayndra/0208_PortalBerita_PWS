const db = require('../models');

async function connectDatabase() {
  try {
    await db.sequelize.authenticate();
    console.log('Koneksi database PostgreSQL berhasil.');

    await db.sequelize.sync();
    console.log('Sinkronisasi tabel selesai.');
  } catch (err) {
    console.error('Koneksi database gagal:', err.message);
    throw err;
  }
}

module.exports = connectDatabase;
