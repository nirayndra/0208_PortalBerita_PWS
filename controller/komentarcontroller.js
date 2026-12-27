const { Op } = require('sequelize');
const { Komentar, Artikel, Pengguna } = require('../models');
const AppError = require('../utils/apperror');
const { sukses } = require('../utils/respon');
const { ambilPaging, buatMeta, escapeLike } = require('../utils/paginasi');

const adalahAdmin = (req) => req.pengguna?.role === 'admin';

const sertakan = () => [{ model: Pengguna, as: 'pengguna', attributes: ['id', 'nama'] }];

const artikelYangBisaDiakses = async (req, artikelId) => {
  const artikel = await Artikel.findByPk(artikelId, { attributes: ['id', 'status'] });
  if (!artikel || (artikel.status !== 'published' && !adalahAdmin(req))) {
    throw new AppError('Artikel tidak ditemukan', 404);
  }
  return artikel;
};

const cariAtauGagal = async (id) => {
  const komentar = await Komentar.findByPk(id);
  if (!komentar) throw new AppError('Komentar tidak ditemukan', 404);
  return komentar;
};

const daftarPerArtikel = async (req, res) => {
  await artikelYangBisaDiakses(req, req.params.artikelId);
  const { page, limit, offset } = ambilPaging(req.query);
  const where = { artikel_id: req.params.artikelId };
  if (req.query.q) where.isi = { [Op.iLike]: `%${escapeLike(req.query.q)}%` };

  const { rows, count } = await Komentar.findAndCountAll({
    where,
    include: sertakan(),
    order: [['createdAt', 'DESC'], ['id', 'DESC']],
    limit,
    offset,
  });
  sukses(res, { data: rows, meta: buatMeta(page, limit, count) });
};

const buat = async (req, res) => {
  await artikelYangBisaDiakses(req, req.params.artikelId);
  const komentar = await Komentar.create({
    artikel_id: req.params.artikelId,
    pengguna_id: req.pengguna.id,
    isi: req.body.isi,
  });
  const lengkap = await Komentar.findByPk(komentar.id, { include: sertakan() });
  sukses(res, { status: 201, message: 'Komentar berhasil ditambahkan', data: lengkap });
};

const ubah = async (req, res) => {
  const komentar = await cariAtauGagal(req.params.id);
  if (komentar.pengguna_id !== req.pengguna.id) {
    throw new AppError('Anda hanya dapat mengubah komentar milik sendiri', 403);
  }
  await komentar.update({ isi: req.body.isi });
  const lengkap = await Komentar.findByPk(komentar.id, { include: sertakan() });
  sukses(res, { message: 'Komentar berhasil diubah', data: lengkap });
};

const hapus = async (req, res) => {
  const komentar = await cariAtauGagal(req.params.id);
  if (komentar.pengguna_id !== req.pengguna.id && !adalahAdmin(req)) {
    throw new AppError('Anda hanya dapat menghapus komentar milik sendiri', 403);
  }
  await komentar.destroy();
  sukses(res, { message: 'Komentar berhasil dihapus' });
};

const daftarModerasi = async (req, res) => {
  const { page, limit, offset } = ambilPaging(req.query);
  const where = {};
  if (req.query.q) where.isi = { [Op.iLike]: `%${escapeLike(req.query.q)}%` };
  if (req.query.artikel_id) where.artikel_id = req.query.artikel_id;
  if (req.query.pengguna_id) where.pengguna_id = req.query.pengguna_id;

  const { rows, count } = await Komentar.findAndCountAll({
    where,
    include: [...sertakan(), { model: Artikel, as: 'artikel', attributes: ['id', 'judul', 'slug'] }],
    order: [['createdAt', 'DESC'], ['id', 'DESC']],
    limit,
    offset,
  });
  sukses(res, { data: rows, meta: buatMeta(page, limit, count) });
};

module.exports = { daftarPerArtikel, buat, ubah, hapus, daftarModerasi };
