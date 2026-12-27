const express = require('express');
const artikelController = require('../controller/artikelcontroller');
const komentarController = require('../controller/komentarcontroller');
const { auth, authOpsional } = require('../middleware/auth');
const role = require('../middleware/role');
const validate = require('../middleware/validate');
const { uploadThumbnail } = require('../middleware/upload');
const v = require('../middleware/validators/artikelvalidator');
const vk = require('../middleware/validators/komentarvalidator');

const router = express.Router();

router.get('/', authOpsional, v.validasiDaftar, validate, artikelController.daftar);

router.get('/slug/:slug', authOpsional, v.validasiSlug, validate, artikelController.detailBySlug);

router.get('/:id', authOpsional, v.validasiId, validate, artikelController.detailById);

router.post('/', auth, role('admin'), uploadThumbnail, v.validasiBuat, validate, artikelController.buat);

router.put('/:id', auth, role('admin'), uploadThumbnail, v.validasiUbah, validate, artikelController.ubah);

router.delete('/:id', auth, role('admin'), v.validasiId, validate, artikelController.hapus);

router.get('/:artikelId/komentar', authOpsional, vk.validasiDaftarArtikel, validate, komentarController.daftarPerArtikel);

router.post('/:artikelId/komentar', auth, vk.validasiBuat, validate, komentarController.buat);

module.exports = router;
