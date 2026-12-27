const { Op } = require('sequelize');
const { Pengumuman, Pengguna } = require('../models');
const AppError = require('../utils/apperror');
const { sukses } = require('../utils/respon');
const { ambilPaging, buatMeta, escapeLike } = require('../utils/paginasi');

const adalahAdmin = (req) => req.pengguna?.role === 'admin';

const hariIni = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());

const sertakan = () => [{ model: Pengguna, as: 'penulis', attributes: ['id', 'nama'] }];

const kondisiStatus = (status, hari) => {
  const mulaiTerlewat = { [Op.or]: [{ tanggal_mulai: null }, { tanggal_mulai: { [Op.lte]: hari } }] };
  const belumBerakhir = { [Op.or]: [{ tanggal_berakhir: null }, { tanggal_berakhir: { [Op.gte]: hari } }] };
  if (status === 'berlaku') return { [Op.and]: [mulaiTerlewat, belumBerakhir] };
  if (status === 'berakhir') return { tanggal_berakhir: { [Op.lt]: hari } };
  return { tanggal_mulai: { [Op.gt]: hari } };
};

const cariAtauGagal = async (id) => {
  const pengumuman = await Pengumuman.findByPk(id, { include: sertakan() });
  if (!pengumuman) throw new AppError('Pengumuman tidak ditemukan', 404);
  return pengumuman;
};

const daftar = async (req, res) => {
  const { page, limit, offset } = ambilPaging(req.query);
  const dan = [];
  if (adalahAdmin(req)) {
    if (req.query.status) dan.push(kondisiStatus(req.query.status, hariIni()));
  } else {
    dan.push(kondisiStatus('berlaku', hariIni()));
  }
  if (req.query.q) {
    const pola = `%${escapeLike(req.query.q)}%`;
    dan.push({ [Op.or]: [{ judul: { [Op.iLike]: pola } }, { isi: { [Op.iLike]: pola } }] });
  }

  const { rows, count } = await Pengumuman.findAndCountAll({
    where: dan.length ? { [Op.and]: dan } : {},
    include: sertakan(),
    order: [['createdAt', 'DESC'], ['id', 'DESC']],
    limit,
    offset,
  });
  sukses(res, { data: rows, meta: buatMeta(page, limit, count) });
};

const detail = async (req, res) => {
  const pengumuman = await cariAtauGagal(req.params.id);
  if (!adalahAdmin(req)) {
    const hari = hariIni();
    const { tanggal_mulai: mulai, tanggal_berakhir: akhir } = pengumuman;
    if ((mulai && mulai > hari) || (akhir && akhir < hari)) {
      throw new AppError('Pengumuman tidak ditemukan', 404);
    }
  }
  sukses(res, { data: pengumuman });
};

const buat = async (req, res) => {
  const { judul, isi, tanggal_mulai: mulai, tanggal_berakhir: akhir } = req.body;
  const baru = await Pengumuman.create({
    pengguna_id: req.pengguna.id,
    judul,
    isi,
    tanggal_mulai: mulai || null,
    tanggal_berakhir: akhir || null,
  });
  sukses(res, { status: 201, message: 'Pengumuman berhasil dibuat', data: await cariAtauGagal(baru.id) });
};

const ubah = async (req, res) => {
  const pengumuman = await cariAtauGagal(req.params.id);
  const data = {};
  ['judul', 'isi', 'tanggal_mulai', 'tanggal_berakhir'].forEach((k) => {
    if (req.body[k] !== undefined) data[k] = req.body[k] === '' ? null : req.body[k];
  });
  if (Object.keys(data).length === 0) throw new AppError('Tidak ada data yang diubah', 400);
  await pengumuman.update(data);
  sukses(res, { message: 'Pengumuman berhasil diubah', data: await cariAtauGagal(pengumuman.id) });
};

const hapus = async (req, res) => {
  const pengumuman = await cariAtauGagal(req.params.id);
  await pengumuman.destroy();
  sukses(res, { message: 'Pengumuman berhasil dihapus' });
};

module.exports = { daftar, detail, buat, ubah, hapus };
