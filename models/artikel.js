module.exports = (sequelize, DataTypes) => {
  const CASCADE = { onDelete: 'CASCADE', onUpdate: 'CASCADE' };
  const RESTRICT = { onDelete: 'RESTRICT', onUpdate: 'CASCADE' };

  const Artikel = sequelize.define(
    'Artikel',
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      pengguna_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      judul: {
        type: DataTypes.STRING(255),
        allowNull: false,
        validate: { notEmpty: { msg: 'Judul wajib diisi' } },
      },
      slug: {
        type: DataTypes.STRING(280),
        allowNull: false,
        unique: true,
      },
      isi: {
        type: DataTypes.TEXT,
        allowNull: false,
        validate: { notEmpty: { msg: 'Isi berita wajib diisi' } },
      },
      url_thumbnail: {
        type: DataTypes.STRING(500),
        allowNull: true,
      },
      tag_lokasi: {
        type: DataTypes.STRING(100),
        allowNull: true,
      },
      status: {
        type: DataTypes.ENUM('draft', 'published'),
        allowNull: false,
        defaultValue: 'draft',
      },
    },
    {
      tableName: 'artikel',
      indexes: [
        { fields: ['pengguna_id'] },
        { fields: ['tag_lokasi'] },
        { fields: ['status'] },
      ],
    }
  );

  Artikel.associate = (models) => {
    Artikel.belongsTo(models.Pengguna, { foreignKey: 'pengguna_id', as: 'penulis', ...RESTRICT });
    Artikel.belongsToMany(models.Kategori, {
      through: models.ArtikelKategori,
      foreignKey: 'artikel_id',
      otherKey: 'kategori_id',
      as: 'kategori',
      constraints: false,
    });
    Artikel.hasMany(models.Komentar, { foreignKey: 'artikel_id', as: 'komentar', ...CASCADE });
  };

  return Artikel;
};
