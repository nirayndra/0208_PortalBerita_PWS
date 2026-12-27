const express = require('express');
const komentarController = require('../controller/komentarcontroller');
const { auth } = require('../middleware/auth');
const role = require('../middleware/role');
const validate = require('../middleware/validate');
const v = require('../middleware/validators/komentarvalidator');

const router = express.Router();

router.get('/', auth, role('admin'), v.validasiModerasi, validate, komentarController.daftarModerasi);

router.put('/:id', auth, v.validasiUbah, validate, komentarController.ubah);

router.delete('/:id', auth, v.validasiId, validate, komentarController.hapus);

module.exports = router;
