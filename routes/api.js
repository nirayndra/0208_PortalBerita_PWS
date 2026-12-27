const express = require('express');

const router = express.Router();

router.use('/auth', require('./authroutes'));
router.use('/kategori', require('./kategoriroutes'));
router.use('/artikel', require('./artikelroutes'));
router.use('/komentar', require('./komentarroutes'));
router.use('/pengumuman', require('./pengumumanroutes'));

module.exports = router;