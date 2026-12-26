module.exports = (sequelize, DataTypes) => {
  const CASCADE = { onDelete: 'CASCADE', onUpdate: 'CASCADE' };
  const RESTRICT = { onDelete: 'RESTRICT', onUpdate: 'CASCADE' };

  const Pengguna = sequelize.define(
    'Pengguna',
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      nama: {
        type: DataTypes.STRING(100),
        allowNull: false,
        validate: { notEmpty: { msg: 'Nama wajib diisi' } },
      },
      email: {
        type: DataTypes.STRING(150),
        allowNull: false,
        unique: true,
        validate: { isEmail: { msg: 'Format email tidak valid' } },
      },
      password: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },
      role: {
        type: DataTypes.ENUM('admin', 'reader'),
        allowNull: false,
        defaultValue: 'reader',
      },
      refresh_token: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
    },
    {
      tableName: 'pengguna',

      defaultScope: {
        attributes: { exclude: ['password', 'refresh_token'] },
      },
    }
  );

  Pengguna.prototype.toJSON = function () {
    const values = { ...this.get() };
    delete values.password;
    delete values.refresh_token;
    return values;
  };

  Pengguna.associate = (models) => {
    Pengguna.hasMany(models.Artikel, { foreignKey: 'pengguna_id', as: 'artikel', ...RESTRICT });
    Pengguna.hasMany(models.Komentar, { foreignKey: 'pengguna_id', as: 'komentar', ...CASCADE });
    Pengguna.hasMany(models.Pengumuman, { foreignKey: 'pengguna_id', as: 'pengumuman', ...RESTRICT });
  };

  return Pengguna;
};
