module.exports = (sequelize, DataTypes) => {
  const RESTRICT = { onDelete: 'RESTRICT', onUpdate: 'CASCADE' };

  const Pengumuman = sequelize.define(
    'Pengumuman',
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
        type: DataTypes.STRING(200),
        allowNull: false,
        validate: { notEmpty: { msg: 'Judul pengumuman wajib diisi' } },
      },
      isi: {
        type: DataTypes.TEXT,
        allowNull: false,
        validate: { notEmpty: { msg: 'Isi pengumuman wajib diisi' } },
      },
      tanggal_mulai: {
        type: DataTypes.DATEONLY,
        allowNull: true,
      },
      tanggal_berakhir: {
        type: DataTypes.DATEONLY,
        allowNull: true,
      },
    },
    {
      tableName: 'pengumuman',
      indexes: [{ fields: ['pengguna_id'] }, { fields: ['tanggal_mulai', 'tanggal_berakhir'] }],
      validate: {
        berakhirSetelahMulai() {
          if (this.tanggal_mulai && this.tanggal_berakhir && this.tanggal_berakhir < this.tanggal_mulai) {
            throw new Error('Tanggal berakhir tidak boleh sebelum tanggal mulai');
          }
        },
      },
    }
  );

  Pengumuman.associate = (models) => {
    Pengumuman.belongsTo(models.Pengguna, { foreignKey: 'pengguna_id', as: 'penulis', ...RESTRICT });
  };

  return Pengumuman;
};
