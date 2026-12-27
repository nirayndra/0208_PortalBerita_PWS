const bcrypt = require('bcrypt');
const { Op } = require('sequelize');
const { Pengguna } = require('../models');
const AppError = require('../utils/apperror');
const { sukses } = require('../utils/respon');
const { ambilPaging, buatMeta, escapeLike } = require('../utils/paginasi');

const SALT_ROUNDS = 10;

const cariAtauGagal = async (id) => {
  const pengguna = await Pengguna.findByPk(id);
  if (!pengguna) throw new AppError('Pengguna tidak ditemukan', 404);
  return pengguna;
};

const pastikanEmailBelumDipakai = async (email, kecualiId) => {
  const where = { email };
  if (kecualiId) where.id = { [Op.ne]: kecualiId };
  if (await Pengguna.count({ where })) throw new AppError('Email sudah terdaftar', 409);
};

const daftar = async (req, res) => {
  const { page, limit, offset } = ambilPaging(req.query);
  const where = {};
  if (req.query.role) where.role = req.query.role;
  if (req.query.q) {
    const pola = `%${escapeLike(req.query.q)}%`;
    where[Op.or] = [{ nama: { [Op.iLike]: pola } }, { email: { [Op.iLike]: pola } }];
  }
  const { rows, count } = await Pengguna.findAndCountAll({
    where,
    order: [['nama', 'ASC'], ['id', 'ASC']],
    limit,
    offset,
  });
  sukses(res, { data: rows, meta: buatMeta(page, limit, count) });
};

const detail = async (req, res) => {
  sukses(res, { data: await cariAtauGagal(req.params.id) });
};

const buat = async (req, res) => {
  const { nama, email, password, role } = req.body;
  await pastikanEmailBelumDipakai(email);
  const pengguna = await Pengguna.create({
    nama,
    email,
    role,
    password: await bcrypt.hash(password, SALT_ROUNDS),
  });
  sukses(res, { status: 201, message: 'Pengguna berhasil dibuat', data: pengguna });
};

const ubah = async (req, res) => {
  const pengguna = await cariAtauGagal(req.params.id);
  const { nama, email, password, role } = req.body;
  const data = {};

  if (nama !== undefined) data.nama = nama;
  if (email !== undefined && email !== pengguna.email) {
    await pastikanEmailBelumDipakai(email, pengguna.id);
    data.email = email;
  }
  if (role !== undefined && role !== pengguna.role) {
    if (pengguna.id === req.pengguna.id) throw new AppError('Anda tidak dapat mengubah role akun sendiri', 403);
    data.role = role;
  }
  if (password !== undefined) data.password = await bcrypt.hash(password, SALT_ROUNDS);

  if (Object.keys(data).length === 0) throw new AppError('Tidak ada data yang diubah', 400);

  if (data.password || data.role) data.refresh_token = null;

  await pengguna.update(data);
  sukses(res, { message: 'Pengguna berhasil diubah', data: pengguna });
};

const hapus = async (req, res) => {
  const pengguna = await cariAtauGagal(req.params.id);
  if (pengguna.id === req.pengguna.id) throw new AppError('Anda tidak dapat menghapus akun sendiri', 403);
  try {
    await pengguna.destroy();
  } catch (err) {
    if (err.name === 'SequelizeForeignKeyConstraintError') {
      throw new AppError('Akun masih tercatat sebagai penulis artikel atau penerbit pengumuman dan tidak bisa dihapus', 409);
    }
    throw err;
  }
  sukses(res, { message: 'Pengguna berhasil dihapus' });
};

module.exports = { daftar, detail, buat, ubah, hapus };
