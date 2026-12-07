const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const pool = require('../config/db');
const { requireAdmin } = require('../middleware/auth');

const router = express.Router();
const wilayahValues = ['Sekitar Kampus', 'Area Kos', 'Pusat Kota', 'Lainnya'];
const keperluanValues = ['Wisuda', 'Ulang Tahun', 'Anniversary', 'Hadiah Lainnya'];
const statusValues = ['Pre-Order', 'Diproses', 'Siap Kirim', 'Selesai'];
const zonaValues = ['Area Dekat (0-3 km)', 'Area Sedang (3-7 km)', 'Area Jauh (7-10 km)', 'Luar Zona (>10 km)'];
const paymentMethods = ['Transfer Bank BRI', 'Transfer Bank BCA', 'E-Wallet DANA / GoPay'];
const paymentStatuses = ['Menunggu Verifikasi', 'Lunas / Terverifikasi', 'Ditolak'];

const upload = multer({
  storage: multer.diskStorage({
    destination(req, file, callback) {
      callback(null, req.app.locals.paymentUploadDirectory || path.join(__dirname, '..', 'public', 'uploads', 'bukti'));
    },
    filename(req, file, callback) {
      const extension = path.extname(file.originalname).toLowerCase();
      callback(null, `${Date.now()}-${crypto.randomBytes(12).toString('hex')}${extension}`);
    }
  }),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter(req, file, callback) {
    const allowedTypes = new Map([
      ['.jpg', 'image/jpeg'],
      ['.jpeg', 'image/jpeg'],
      ['.png', 'image/png'],
      ['.webp', 'image/webp']
    ]);
    const extension = path.extname(file.originalname).toLowerCase();
    if (allowedTypes.get(extension) !== file.mimetype) {
      const error = badRequest('Bukti pembayaran harus berupa JPG, JPEG, PNG, atau WEBP.');
      callback(error);
      return;
    }
    callback(null, true);
  }
});

function badRequest(message) {
  const error = new Error(message);
  error.status = 400;
  return error;
}

function haversineKm(lat1, lon1, lat2, lon2) {
  const radians = (degrees) => degrees * Math.PI / 180;
  const dLat = radians(lat2 - lat1);
  const dLon = radians(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2
    + Math.cos(radians(lat1)) * Math.cos(radians(lat2)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function deliveryFor(distanceKm) {
  if (distanceKm <= 3) return { zone: zonaValues[0], fee: 5000 };
  if (distanceKm <= 7) return { zone: zonaValues[1], fee: 10000 };
  if (distanceKm <= 10) return { zone: zonaValues[2], fee: 15000 };
  return { zone: zonaValues[3], fee: 25000 };
}

function validCoordinate(value, minimum, maximum, fieldName) {
  const number = Number(value);
  if (!Number.isFinite(number) || number < minimum || number > maximum) {
    throw badRequest(`${fieldName} tidak valid.`);
  }
  return number;
}

async function hasValidImageSignature(file) {
  const handle = await fs.promises.open(file.path, 'r');
  try {
    const header = Buffer.alloc(12);
    const { bytesRead } = await handle.read(header, 0, header.length, 0);
    if (file.mimetype === 'image/jpeg') return bytesRead >= 3 && header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff;
    if (file.mimetype === 'image/png') return header.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    if (file.mimetype === 'image/webp') return header.toString('ascii', 0, 4) === 'RIFF' && header.toString('ascii', 8, 12) === 'WEBP';
    return false;
  } finally {
    await handle.close();
  }
}

router.get('/', requireAdmin, async (req, res, next) => {
  try {
    const conditions = [];
    const values = [];
    const filters = [
      ['wilayah', wilayahValues, 'p.wilayah'],
      ['keperluan', keperluanValues, 'p.keperluan'],
      ['zona_pengiriman', zonaValues, 'p.zona_pengiriman'],
      ['status', statusValues, 'p.status_pesanan']
    ];

    for (const [parameter, allowed, column] of filters) {
      const value = req.query[parameter];
      if (value) {
        if (!allowed.includes(value)) throw badRequest(`Filter ${parameter} tidak valid.`);
        conditions.push(`${column} = ?`);
        values.push(value);
      }
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const [rows] = await pool.query(
      `SELECT p.*, pr.nama_produk, pr.kategori, pr.harga AS harga_produk
       FROM pesanan p
       LEFT JOIN produk pr ON pr.produk_id = p.produk_id
       ${where}
       ORDER BY p.tanggal_pesan DESC, p.pesanan_id DESC`,
      values
    );
    res.json(rows);
  } catch (error) {
    next(error);
  }
});

router.post('/', upload.single('bukti_pembayaran'), async (req, res, next) => {
  let connection;
  try {
    const {
      nama_pelanggan: nama,
      nomor_wa: nomorWa,
      produk_id: productId,
      jumlah,
      keperluan,
      wilayah,
      catatan_custom: customNote,
      alamat_pengiriman: address,
      latitude,
      longitude,
      metode_pembayaran: paymentMethod,
      kode_pelanggan: customerCode
    } = req.body;

    if (!req.file) throw badRequest('Bukti pembayaran wajib diunggah.');
    if (!await hasValidImageSignature(req.file)) throw badRequest('Isi file bukti pembayaran bukan gambar JPG, PNG, atau WEBP yang valid.');
    if (typeof nama !== 'string' || !nama.trim()) throw badRequest('Nama pelanggan wajib diisi.');
    if (!keperluanValues.includes(keperluan)) throw badRequest('Keperluan tidak valid.');
    if (!wilayahValues.includes(wilayah)) throw badRequest('Wilayah tidak valid.');
    if (!paymentMethods.includes(paymentMethod)) throw badRequest('Metode pembayaran tidak valid.');
    const lat = validCoordinate(latitude, -90, 90, 'Latitude');
    const lng = validCoordinate(longitude, -180, 180, 'Longitude');
    const count = Number(jumlah || 1);
    if (!Number.isInteger(count) || count < 1 || count > 100) throw badRequest('Jumlah produk harus berupa bilangan bulat 1-100.');
    const productIdNumber = Number(productId);
    if (!Number.isInteger(productIdNumber) || productIdNumber < 1) throw badRequest('Produk wajib dipilih.');

    connection = await pool.getConnection();
    await connection.beginTransaction();
    const [products] = await connection.query(
      'SELECT produk_id, harga FROM produk WHERE produk_id = ? AND aktif = 1',
      [productIdNumber]
    );
    if (!products.length) throw badRequest('Produk tidak ditemukan.');
    const [production] = await connection.query(
      'SELECT latitude, longitude FROM lokasi_produksi ORDER BY produksi_id LIMIT 1'
    );
    if (!production.length) throw new Error('Lokasi produksi belum diatur pada database.');

    const distance = haversineKm(
      Number(production[0].latitude),
      Number(production[0].longitude),
      lat,
      lng
    );
    const { zone, fee } = deliveryFor(distance);
    const total = Number(products[0].harga) * count + fee;
    const [result] = await connection.execute(
      `INSERT INTO pesanan
       (kode_pelanggan, nama_pelanggan, nomor_wa, produk_id, jumlah, keperluan, wilayah,
        catatan_custom, alamat_pengiriman, latitude, longitude, jarak_km, zona_pengiriman,
        ongkir, total_harga, metode_pembayaran, bukti_pembayaran)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        customerCode ? String(customerCode).trim().slice(0, 20) : null,
        nama.trim().slice(0, 100),
        nomorWa ? String(nomorWa).trim().slice(0, 20) : null,
        productIdNumber,
        count,
        keperluan,
        wilayah,
        customNote ? String(customNote).trim() : null,
        address ? String(address).trim().slice(0, 255) : null,
        lat,
        lng,
        Number(distance.toFixed(2)),
        zone,
        fee,
        total,
        paymentMethod,
        `/uploads/bukti/${req.file.filename}`
      ]
    );

    if (!customerCode) {
      const generatedCode = `P${String(result.insertId).padStart(3, '0')}`;
      await connection.execute(
        'UPDATE pesanan SET kode_pelanggan = ? WHERE pesanan_id = ?',
        [generatedCode, result.insertId]
      );
    }
    await connection.commit();
    res.status(201).json({
      pesanan_id: result.insertId,
      kode_pelanggan: customerCode || `P${String(result.insertId).padStart(3, '0')}`,
      jarak_km: Number(distance.toFixed(2)),
      zona_pengiriman: zone,
      ongkir: fee,
      total_harga: total,
      bukti_pembayaran: `/uploads/bukti/${req.file.filename}`,
      status_pembayaran: paymentStatuses[0]
    });
  } catch (error) {
    if (connection) await connection.rollback();
    if (req.file) {
      try {
        await fs.promises.unlink(req.file.path);
      } catch (cleanupError) {
        if (cleanupError.code !== 'ENOENT') console.error('Gagal membersihkan file bukti pembayaran:', cleanupError);
      }
    }
    next(error);
  } finally {
    if (connection) connection.release();
  }
});

router.patch('/:id/verifikasi', requireAdmin, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { status_pembayaran: status } = req.body;
    if (!Number.isInteger(id) || id < 1) throw badRequest('ID pesanan tidak valid.');
    if (!paymentStatuses.slice(1).includes(status)) throw badRequest('Status pembayaran tidak valid.');
    const [result] = await pool.execute(
      'UPDATE pesanan SET status_pembayaran = ? WHERE pesanan_id = ?',
      [status, id]
    );
    if (!result.affectedRows) return res.status(404).json({ error: 'Pesanan tidak ditemukan.' });
    res.json({ pesanan_id: id, status_pembayaran: status });
  } catch (error) {
    next(error);
  }
});

router.put('/:id', requireAdmin, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { status_pesanan: status } = req.body;
    if (!Number.isInteger(id) || id < 1) throw badRequest('ID pesanan tidak valid.');
    if (!statusValues.includes(status)) throw badRequest('Status pesanan tidak valid.');
    const [existing] = await pool.execute('SELECT pesanan_id FROM pesanan WHERE pesanan_id = ?', [id]);
    if (!existing.length) return res.status(404).json({ error: 'Pesanan tidak ditemukan.' });
    await pool.execute('UPDATE pesanan SET status_pesanan = ? WHERE pesanan_id = ?', [status, id]);
    res.json({ pesanan_id: id, status_pesanan: status });
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', requireAdmin, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) throw badRequest('ID pesanan tidak valid.');
    const [result] = await pool.execute('DELETE FROM pesanan WHERE pesanan_id = ?', [id]);
    if (!result.affectedRows) return res.status(404).json({ error: 'Pesanan tidak ditemukan.' });
    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

module.exports = router;
