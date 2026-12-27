const express = require('express');
const { rateLimit } = require('express-rate-limit');
const authController = require('../controller/authcontroller');
const { auth } = require('../middleware/auth');
const validate = require('../middleware/validate');
const {
  validasiRegister,
  validasiLogin,
  validasiRefresh,
} = require('../middleware/validators/authvalidator');

const router = express.Router();

const pembatasAuth = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  handler: (req, res) =>
    res.status(429).json({ success: false, message: 'Terlalu banyak percobaan. Coba lagi dalam beberapa menit' }),
});

router.post('/register', pembatasAuth, validasiRegister, validate, authController.register);

router.post('/login', pembatasAuth, validasiLogin, validate, authController.login);

router.post('/refresh', validasiRefresh, validate, authController.refresh);

router.post('/logout', auth, authController.logout);

router.get('/me', auth, authController.saya);

module.exports = router;
