require('dotenv').config();

const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const pool = require('./config/db');

const app = express();
const uploadDirectory = path.join(__dirname, 'public', 'uploads', 'bukti');
fs.mkdirSync(uploadDirectory, { recursive: true });

const allowedOrigins = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error('Origin tidak diizinkan oleh konfigurasi CORS.'));
  }
}));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false }));
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'login.html'));
});
app.use(express.static(path.join(__dirname, 'public')));
app.locals.paymentUploadDirectory = uploadDirectory;

app.get('/api/store-config', (req, res) => {
  res.json({
    whatsappNumber: (process.env.WHATSAPP_NUMBER || '6283839393416').replace(/[^0-9]/g, '')
  });
});

app.use('/api', require('./routes/authRoutes'));
app.use('/api/produk', require('./routes/produkRoutes'));
app.use('/api/pesanan', require('./routes/pesananRoutes'));
app.use('/api/orders', require('./routes/pesananRoutes'));
app.use('/api', require('./routes/lokasiRoutes'));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', aplikasi: 'Mipi Vlorist' });
});

app.use((req, res) => {
  res.status(404).json({ error: 'Endpoint tidak ditemukan.' });
});

app.use((error, req, res, next) => {
  console.error(error);
  if (res.headersSent) return next(error);
  const status = error.status || (error.code === 'LIMIT_FILE_SIZE' ? 413 : error.name === 'MulterError' ? 400 : 500);
  res.status(status).json({
    error: status === 500 ? 'Terjadi kesalahan pada server.' : error.message
  });
});

const port = Number(process.env.PORT || 3000);
let server;

async function ensurePaymentColumns() {
  const [columns] = await pool.query(
    `SELECT COLUMN_NAME, CHARACTER_MAXIMUM_LENGTH
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'pesanan'
       AND COLUMN_NAME IN ('metode_pembayaran', 'bukti_pembayaran', 'status_pembayaran')`
  );
  const existing = new Map(columns.map((column) => [column.COLUMN_NAME, column]));
  if (!existing.has('metode_pembayaran')) {
    await pool.query('ALTER TABLE pesanan ADD COLUMN metode_pembayaran VARCHAR(100) NULL');
  } else if (Number(existing.get('metode_pembayaran').CHARACTER_MAXIMUM_LENGTH) < 100) {
    await pool.query('ALTER TABLE pesanan MODIFY COLUMN metode_pembayaran VARCHAR(100) NULL');
  }
  if (!existing.has('bukti_pembayaran')) {
    await pool.query('ALTER TABLE pesanan ADD COLUMN bukti_pembayaran VARCHAR(255) NULL');
  }
  if (!existing.has('status_pembayaran')) {
    await pool.query(
      "ALTER TABLE pesanan ADD COLUMN status_pembayaran ENUM('Menunggu Verifikasi', 'Lunas / Terverifikasi', 'Ditolak') NOT NULL DEFAULT 'Menunggu Verifikasi'"
    );
  }
}

async function startServer() {
  await ensurePaymentColumns();
  server = app.listen(port, () => {
    console.log(`Mipi Vlorist berjalan di http://localhost:${port}`);
  });
}

startServer().catch((error) => {
  console.error('Gagal menyiapkan kolom pembayaran pesanan:', error);
  process.exitCode = 1;
});

async function shutdown() {
  if (server) await new Promise((resolve) => server.close(resolve));
  await pool.end();
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

module.exports = app;
