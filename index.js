require('dotenv').config({ quiet: true });
const express = require('express');
const cors = require('cors');
const connectDatabase = require('./config/db');
const { notFound, errorHandler } = require('./middleware/errorhandler');

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(require('./docs/swagger'));

app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'Backend Portal Berita & Informasi Publik Daerah berjalan',
  });
});

let databaseReady = false;
let databasePromise = null;

app.use('/api', async (req, res, next) => {
  try {
    if (!databaseReady) {
      if (!databasePromise) databasePromise = connectDatabase();
      await databasePromise;
      databaseReady = true;
    }
    next();
  } catch (error) {
    databasePromise = null;
    res.status(500).json({ success: false, message: 'Koneksi database gagal.' });
  }
});

app.use(notFound);
app.use(errorHandler);

if (require.main === module && !process.env.VERCEL) {
  const port = process.env.PORT || 3000;
  app.listen(port, () => {
    console.log(`Server berjalan di http://localhost:${port}`);
  });
}

module.exports = app;