const express = require('express');

const router = express.Router();

router.use('/auth', require('./authroutes'));
router.use('/kategori', require('./kategoriroutes'));

module.exports = router;