module.exports = (sequelize, DataTypes) => {
  const Kategori = sequelize.define(
    'Kategori',
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      nama: {
        type: DataTypes.STRING(100),
        allowNull: false,
        unique: true,
        validate: { notEmpty: { msg: 'Nama kategori wajib diisi' } },
      },
      slug: {
        type: DataTypes.STRING(120),
        allowNull: false,
        unique: true,
      },
    },
    {
      tableName: 'kategori',
    }
  );

  Kategori.associate = (models) => {
    Kategori.belongsToMany(models.Artikel, {
      through: models.ArtikelKategori,
      foreignKey: 'kategori_id',
      otherKey: 'artikel_id',
      as: 'artikel',
      constraints: false,
    });
  };

  return Kategori;
};
