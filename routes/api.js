const express = require('express');

const router = express.Router();

router.use('/auth', require('./authroutes'));

module.exports = router;