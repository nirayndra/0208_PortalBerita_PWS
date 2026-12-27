const { Op } = require('sequelize');

const buatSlug = (teks) =>
  String(teks)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100)
    .replace(/-+$/g, '') || 'item';

const slugUnik = async (Model, teks, { kecualiId } = {}) => {
  const dasar = buatSlug(teks);
  let kandidat = dasar;
  let nomor = 1;
  for (;;) {
    const where = { slug: kandidat };
    if (kecualiId) where.id = { [Op.ne]: kecualiId };
    const ada = await Model.count({ where });
    if (!ada) return kandidat;
    nomor += 1;
    kandidat = `${dasar}-${nomor}`;
  }
};

module.exports = { buatSlug, slugUnik };
