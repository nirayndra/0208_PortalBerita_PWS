const multer = require('multer');
const AppError = require('../utils/apperror');

const MIME_DIIZINKAN = ['image/jpeg', 'image/png', 'image/webp'];

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => {
    if (!MIME_DIIZINKAN.includes(file.mimetype)) {
      return cb(new AppError('Hanya gambar JPEG, PNG, atau WEBP yang diperbolehkan', 400));
    }
    return cb(null, true);
  },
});

const uploadThumbnail = upload.single('thumbnail');

module.exports = { uploadThumbnail };
