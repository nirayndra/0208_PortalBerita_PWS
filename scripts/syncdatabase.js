require('dotenv').config({ quiet: true });
const { sequelize } = require('../models');

const sinkron = async () => {
  await sequelize.authenticate();
  const { database, host } = sequelize.config;
  console.log(`Terhubung ke database "${database}" di ${host}.`);
  await sequelize.sync();
  const tabel = (await sequelize.getQueryInterface().showAllTables()).sort();
  console.log(`Tabel tersedia (${tabel.length}): ${tabel.join(', ')}`);
};

sinkron()
  .catch((err) => {
    console.error('Sinkronisasi gagal:', err.message);
    process.exitCode = 1;
  })
  .finally(() => sequelize.close());
