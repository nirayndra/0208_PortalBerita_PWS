module.exports = (sequelize, DataTypes) => {
  const ArtikelKategori = sequelize.define(
    'ArtikelKategori',
    {
      artikel_id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        allowNull: false,
        references: { model: 'artikel', key: 'id' },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
      },
      kategori_id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        allowNull: false,
        references: { model: 'kategori', key: 'id' },
        onDelete: 'RESTRICT',
        onUpdate: 'CASCADE',
      },
    },
    {
      tableName: 'artikel_kategori',
      timestamps: false,
      indexes: [{ fields: ['kategori_id'] }],
    }
  );

  return ArtikelKategori;
};
