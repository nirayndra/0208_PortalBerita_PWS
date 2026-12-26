require('dotenv').config({ quiet: true });

const umum = {
  dialect: 'postgres',
  logging: process.env.NODE_ENV === 'development' ? console.log : false,
  pool: { max: process.env.VERCEL ? 2 : 10, min: 0, idle: 10000, acquire: 30000 },
  define: {
    underscored: true,
    timestamps: true,
  },
};

const dariUrl = {
  ...umum,
  use_env_variable: 'POSTGRES_URL',
  dialectOptions: { ssl: { require: true, rejectUnauthorized: false } },
};

const dariVariabel = {
  ...umum,
  username: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  host: process.env.DB_HOST,
  port: process.env.DB_PORT || 5432,
  dialectOptions:
    process.env.DB_SSL === 'true' ? { ssl: { require: true, rejectUnauthorized: false } } : {},
};

const aktif = process.env.POSTGRES_URL ? dariUrl : dariVariabel;

module.exports = {
  development: aktif,
  test: aktif,
  production: aktif,
};
