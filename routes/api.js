const express = require('express');

const router = express.Router();

router.use('/auth', require('./authroutes'));
router.use('/kategori', require('./kategoriroutes'));
router.use('/komentar', require('./komentarroutes'));

module.exports = router;