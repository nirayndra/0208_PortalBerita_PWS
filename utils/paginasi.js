const ambilPaging = (query) => {
  const page = parseInt(query.page, 10) || 1;
  const limit = parseInt(query.limit, 10) || 10;
  return { page, limit, offset: (page - 1) * limit };
};

const buatMeta = (page, limit, total) => ({
  page,
  limit,
  total,
  totalPages: Math.ceil(total / limit),
});

const escapeLike = (teks) => String(teks).replace(/[\\%_]/g, '\\$&');

module.exports = { ambilPaging, buatMeta, escapeLike };
