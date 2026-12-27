const express = require('express');
const kategoriController = require('../controller/kategoricontroller');
const { auth } = require('../middleware/auth');
const role = require('../middleware/role');
const validate = require('../middleware/validate');
const v = require('../middleware/validators/kategorivalidator');

const router = express.Router();

router.get('/', v.validasiDaftar, validate, kategoriController.daftar);

router.get('/:id', v.validasiId, validate, kategoriController.detail);

router.post('/', auth, role('admin'), v.validasiBuat, validate, kategoriController.buat);

router.put('/:id', auth, role('admin'), v.validasiUbah, validate, kategoriController.ubah);

router.delete('/:id', auth, role('admin'), v.validasiId, validate, kategoriController.hapus);

module.exports = router;
