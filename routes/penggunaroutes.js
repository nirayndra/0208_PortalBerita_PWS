const express = require('express');
const penggunaController = require('../controller/penggunacontroller');
const { auth } = require('../middleware/auth');
const role = require('../middleware/role');
const validate = require('../middleware/validate');
const v = require('../middleware/validators/penggunavalidator');

const router = express.Router();

router.use(auth, role('admin'));

router.get('/', v.validasiDaftar, validate, penggunaController.daftar);

router.get('/:id', v.validasiId, validate, penggunaController.detail);

router.post('/', v.validasiBuat, validate, penggunaController.buat);

router.put('/:id', v.validasiUbah, validate, penggunaController.ubah);

router.delete('/:id', v.validasiId, validate, penggunaController.hapus);

module.exports = router;
