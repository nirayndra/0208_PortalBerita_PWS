const { Op, literal } = require('sequelize');
const { sequelize, Artikel, Kategori, Pengguna } = require('../models');
const AppError = require('../utils/apperror');
const { sukses } = require('../utils/respon');
const { slugUnik } = require('../utils/slug');
const { ambilPaging, buatMeta, escapeLike } = require('../utils/paginasi');
const { simpanGambar, hapusGambar } = require('../utils/storage');

const adalahAdmin = (req) => req.pengguna?.role === 'admin';

const sertakan = () => [
  { model: Pengguna, as: 'penulis', attributes: ['id', 'nama'] },
  { model: Kategori, as: 'kategori', attributes: ['id', 'nama', 'slug'], through: { attributes: [] } },
];

const cariAtauGagal = async (req, where) => {
  const artikel = await Artikel.findOne({ where, include: sertakan() });
  if (!artikel || (artikel.status !== 'published' && !adalahAdmin(req))) {
    throw new AppError('Artikel tidak ditemukan', 404);
  }
  return artikel;
};

const pastikanKategoriAda = async (ids) => {
  const unik = [...new Set(ids)];
  if ((await Kategori.count({ where: { id: unik } })) !== unik.length) {
    throw new AppError('Satu atau lebih kategori tidak ditemukan', 400);
  }
  return unik;
};

const daftar = async (req, res) => {
  const { page, limit, offset } = ambilPaging(req.query);
  const { q, kategori, tag_lokasi: tagLokasi, status } = req.query;

  const where = {};
  const dan = [];
  if (adalahAdmin(req)) {
    if (status) where.status = status;
  } else {
    where.status = 'published';
  }
  if (q) {
    const pola = `%${escapeLike(q)}%`;
    where[Op.or] = [{ judul: { [Op.iLike]: pola } }, { isi: { [Op.iLike]: pola } }];
  }
  if (tagLokasi) where.tag_lokasi = { [Op.iLike]: `%${escapeLike(tagLokasi)}%` };

  if (kategori) {
    const k = await Kategori.findOne({ where: { slug: kategori } });
    if (!k) return sukses(res, { data: [], meta: buatMeta(page, limit, 0) });
    dan.push(literal(`"Artikel"."id" IN (SELECT artikel_id FROM artikel_kategori WHERE kategori_id = ${Number(k.id)})`));
  }
  if (dan.length) where[Op.and] = dan;

  const { rows, count } = await Artikel.findAndCountAll({
    where,
    attributes: { exclude: ['isi'], include: [[literal('LEFT("Artikel"."isi", 200)'), 'ringkasan']] },
    include: sertakan(),
    order: [['createdAt', 'DESC'], ['id', 'DESC']],
    limit,
    offset,
    distinct: true,
  });
  sukses(res, { data: rows, meta: buatMeta(page, limit, count) });
};

const detailById = async (req, res) => {
  sukses(res, { data: await cariAtauGagal(req, { id: req.params.id }) });
};

const detailBySlug = async (req, res) => {
  sukses(res, { data: await cariAtauGagal(req, { slug: req.params.slug }) });
};

const buat = async (req, res) => {
  const { judul, isi, tag_lokasi: tagLokasi, status } = req.body;
  const kategoriIds = await pastikanKategoriAda(req.body.kategori_id);

  const urlThumbnail = req.file ? await simpanGambar(req.file) : null;
  try {
    const artikel = await sequelize.transaction(async (t) => {
      const baru = await Artikel.create(
        {
          pengguna_id: req.pengguna.id,
          judul,
          slug: await slugUnik(Artikel, judul),
          isi,
          url_thumbnail: urlThumbnail,
          tag_lokasi: tagLokasi || null,
          status: status || 'draft',
        },
        { transaction: t }
      );
      await baru.setKategori(kategoriIds, { transaction: t });
      return baru;
    });
    const lengkap = await Artikel.findByPk(artikel.id, { include: sertakan() });
    sukses(res, { status: 201, message: 'Artikel berhasil dibuat', data: lengkap });
  } catch (err) {
    await hapusGambar(urlThumbnail);
    throw err;
  }
};

const ubah = async (req, res) => {
  const artikel = await Artikel.findByPk(req.params.id);
  if (!artikel) throw new AppError('Artikel tidak ditemukan', 404);

  const { judul, isi, tag_lokasi: tagLokasi, status, hapus_thumbnail: hapusThumbnail } = req.body;
  const data = {};
  if (judul !== undefined && judul !== artikel.judul) {
    data.judul = judul;
    data.slug = await slugUnik(Artikel, judul, { kecualiId: artikel.id });
  }
  if (isi !== undefined) data.isi = isi;
  if (tagLokasi !== undefined) data.tag_lokasi = tagLokasi || null;
  if (status !== undefined) data.status = status;

  const kategoriIds = req.body.kategori_id ? await pastikanKategoriAda(req.body.kategori_id) : null;

  const thumbnailLama = artikel.url_thumbnail;
  let thumbnailBaru;
  if (req.file) {
    thumbnailBaru = await simpanGambar(req.file);
    data.url_thumbnail = thumbnailBaru;
  } else if (String(hapusThumbnail) === 'true') {
    data.url_thumbnail = null;
  }

  if (Object.keys(data).length === 0 && !kategoriIds) {
    throw new AppError('Tidak ada data yang diubah', 400);
  }

  try {
    await sequelize.transaction(async (t) => {
      if (Object.keys(data).length) await artikel.update(data, { transaction: t });
      if (kategoriIds) await artikel.setKategori(kategoriIds, { transaction: t });
    });
  } catch (err) {
    await hapusGambar(thumbnailBaru);
    throw err;
  }
  if ('url_thumbnail' in data) await hapusGambar(thumbnailLama);

  const lengkap = await Artikel.findByPk(artikel.id, { include: sertakan() });
  sukses(res, { message: 'Artikel berhasil diubah', data: lengkap });
};

const hapus = async (req, res) => {
  const artikel = await Artikel.findByPk(req.params.id);
  if (!artikel) throw new AppError('Artikel tidak ditemukan', 404);
  const thumbnail = artikel.url_thumbnail;
  await artikel.destroy();
  await hapusGambar(thumbnail);
  sukses(res, { message: 'Artikel berhasil dihapus' });
};

module.exports = { daftar, detailById, detailBySlug, buat, ubah, hapus };
