const express = require('express');
const pengumumanController = require('../controller/pengumumancontroller');
const { auth, authOpsional } = require('../middleware/auth');
const role = require('../middleware/role');
const validate = require('../middleware/validate');
const v = require('../middleware/validators/pengumumanvalidator');

const router = express.Router();

router.get('/', authOpsional, v.validasiDaftar, validate, pengumumanController.daftar);

router.get('/:id', authOpsional, v.validasiId, validate, pengumumanController.detail);

router.post('/', auth, role('admin'), v.validasiBuat, validate, pengumumanController.buat);

router.put('/:id', auth, role('admin'), v.validasiUbah, validate, pengumumanController.ubah);

router.delete('/:id', auth, role('admin'), v.validasiId, validate, pengumumanController.hapus);

module.exports = router;
