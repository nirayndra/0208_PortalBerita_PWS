module.exports = (sequelize, DataTypes) => {
  const CASCADE = { onDelete: 'CASCADE', onUpdate: 'CASCADE' };

  const Komentar = sequelize.define(
    'Komentar',
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      artikel_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      pengguna_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      isi: {
        type: DataTypes.TEXT,
        allowNull: false,
        validate: { notEmpty: { msg: 'Isi komentar wajib diisi' } },
      },
    },
    {
      tableName: 'komentar',
      indexes: [{ fields: ['artikel_id'] }, { fields: ['pengguna_id'] }],
    }
  );

  Komentar.associate = (models) => {
    Komentar.belongsTo(models.Artikel, { foreignKey: 'artikel_id', as: 'artikel', ...CASCADE });
    Komentar.belongsTo(models.Pengguna, { foreignKey: 'pengguna_id', as: 'pengguna', ...CASCADE });
  };

  return Komentar;
};
