const express = require('express');

const router = express.Router();

router.use('/auth', require('./authroutes'));
router.use('/kategori', require('./kategoriroutes'));
router.use('/artikel', require('./artikelroutes'));
router.use('/komentar', require('./komentarroutes'));
router.use('/pengumuman', require('./pengumumanroutes'));
router.use('/pengguna', require('./penggunaroutes'));

module.exports = router;