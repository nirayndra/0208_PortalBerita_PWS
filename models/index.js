const fs = require('fs');
const path = require('path');
const Sequelize = require('sequelize');
const pg = require('pg');

const basename = path.basename(__filename);
const env = process.env.NODE_ENV || 'development';
const config = require('../config/config')[env];

let sequelize;
if (config.use_env_variable) {
  const url = new URL(process.env[config.use_env_variable]);
  url.searchParams.delete('sslmode');
  sequelize = new Sequelize(url.toString(), { ...config, dialectModule: pg });
} else {
  sequelize = new Sequelize(config.database, config.username, config.password, {
    ...config,
    dialectModule: pg,
  });
}

const db = {};

fs.readdirSync(__dirname)
  .filter((file) => file.indexOf('.') !== 0 && file !== basename && file.slice(-3) === '.js')
  .forEach((file) => {
    const model = require(path.join(__dirname, file))(sequelize, Sequelize.DataTypes);
    db[model.name] = model;
  });

Object.keys(db).forEach((namaModel) => {
  if (db[namaModel].associate) {
    db[namaModel].associate(db);
  }
});

db.sequelize = sequelize;
db.Sequelize = Sequelize;

module.exports = db;
