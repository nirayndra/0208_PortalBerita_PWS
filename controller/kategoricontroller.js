const { Op } = require('sequelize');
const { Kategori } = require('../models');
const AppError = require('../utils/apperror');
const { sukses } = require('../utils/respon');
const { slugUnik } = require('../utils/slug');
const { ambilPaging, buatMeta, escapeLike } = require('../utils/paginasi');

const cariAtauGagal = async (id) => {
  const kategori = await Kategori.findByPk(id);
  if (!kategori) throw new AppError('Kategori tidak ditemukan', 404);
  return kategori;
};

const pastikanNamaBelumDipakai = async (nama, kecualiId) => {
  const where = { nama: { [Op.iLike]: escapeLike(nama) } };
  if (kecualiId) where.id = { [Op.ne]: kecualiId };
  if (await Kategori.count({ where })) throw new AppError('Nama kategori sudah dipakai', 409);
};

const daftar = async (req, res) => {
  const { page, limit, offset } = ambilPaging(req.query);
  const where = {};
  if (req.query.q) where.nama = { [Op.iLike]: `%${escapeLike(req.query.q)}%` };

  const { rows, count } = await Kategori.findAndCountAll({
    where,
    order: [['nama', 'ASC']],
    limit,
    offset,
  });
  sukses(res, { data: rows, meta: buatMeta(page, limit, count) });
};

const detail = async (req, res) => {
  sukses(res, { data: await cariAtauGagal(req.params.id) });
};

const buat = async (req, res) => {
  const { nama } = req.body;
  await pastikanNamaBelumDipakai(nama);
  const kategori = await Kategori.create({ nama, slug: await slugUnik(Kategori, nama) });
  sukses(res, { status: 201, message: 'Kategori berhasil dibuat', data: kategori });
};

const ubah = async (req, res) => {
  const kategori = await cariAtauGagal(req.params.id);
  const { nama } = req.body;
  if (nama !== kategori.nama) {
    await pastikanNamaBelumDipakai(nama, kategori.id);
    await kategori.update({ nama, slug: await slugUnik(Kategori, nama, { kecualiId: kategori.id }) });
  }
  sukses(res, { message: 'Kategori berhasil diubah', data: kategori });
};

const hapus = async (req, res) => {
  const kategori = await cariAtauGagal(req.params.id);
  try {
    await kategori.destroy();
  } catch (err) {
    if (err.name === 'SequelizeForeignKeyConstraintError') {
      throw new AppError('Kategori masih dipakai oleh artikel dan tidak bisa dihapus', 409);
    }
    throw err;
  }
  sukses(res, { message: 'Kategori berhasil dihapus' });
};

module.exports = { daftar, detail, buat, ubah, hapus };
