const notFound = (req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.originalUrl} tidak ditemukan`,
  });
};

const errorHandler = (err, req, res, next) => {
  let status = err.status || 500;
  let message = err.message || 'Terjadi kesalahan pada server';
  let errors;

  if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Format JSON pada body request tidak valid';
  } else if (err.name === 'MulterError') {
    status = 400;
    message = err.code === 'LIMIT_FILE_SIZE'
      ? 'Ukuran gambar maksimal 2 MB'
      : 'Upload gagal. Kirim satu file gambar pada field "thumbnail"';
  } else if (err.name === 'SequelizeUniqueConstraintError') {
    status = 409;
    message = 'Data sudah ada (nilai harus unik)';
    errors = err.errors.map((e) => ({ field: e.path, message: e.message }));
  } else if (err.name === 'SequelizeValidationError') {
    status = 400;
    message = 'Validasi data gagal';
    errors = err.errors.map((e) => ({ field: e.path, message: e.message }));
  } else if (err.name === 'SequelizeForeignKeyConstraintError') {
    status = 409;
    message = 'Data masih dipakai oleh data lain atau referensi tidak valid';
  } else if (err.name === 'SequelizeDatabaseError') {
    status = 400;
    message = 'Data yang dikirim tidak sesuai format';
  }

  if (status >= 500) {
    console.error(err);
    if (process.env.NODE_ENV === 'production') message = 'Terjadi kesalahan pada server';
  }

  const body = { success: false, message };
  if (errors) body.errors = errors;
  res.status(status).json(body);
};

module.exports = { notFound, errorHandler };
