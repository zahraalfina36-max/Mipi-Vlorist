const express = require('express');
const pool = require('../config/db');
const { requireAdmin } = require('../middleware/auth');

const router = express.Router();
const wilayahValues = ['Sekitar Kampus', 'Area Kos', 'Pusat Kota', 'Lainnya'];
const keperluanValues = ['Wisuda', 'Ulang Tahun', 'Anniversary', 'Hadiah Lainnya'];
const statusValues = ['Pre-Order', 'Diproses', 'Siap Kirim', 'Selesai'];

function validPoint(latitude, longitude) {
  const lat = Number(latitude);
  const lng = Number(longitude);
  if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lng) || lng < -180 || lng > 180) {
    const error = new Error('Koordinat latitude dan longitude wajib valid.');
    error.status = 400;
    throw error;
  }
  return [lat, lng];
}

router.get('/public-locations', async (req, res, next) => {
  try {
    const [[production], [campuses]] = await Promise.all([
      pool.query('SELECT nama_tempat, alamat, latitude, longitude FROM lokasi_produksi ORDER BY produksi_id'),
      pool.query('SELECT nama_kampus, tanggal_wisuda, keterangan_promo, latitude, longitude FROM kampus_wisuda ORDER BY tanggal_wisuda')
    ]);
    res.json({ produksi: production, kampus_wisuda: campuses });
  } catch (error) {
    next(error);
  }
});

router.get('/geospasial', requireAdmin, async (req, res, next) => {
  try {
    const [
      [production],
      [orders],
      [campuses],
      [competitors],
      [byRegion],
      [byPurpose],
      [byZone],
      [byProduct]
    ] = await Promise.all([
      pool.query('SELECT * FROM lokasi_produksi ORDER BY produksi_id'),
      pool.query(
        `SELECT p.*, pr.nama_produk, pr.kategori
         FROM pesanan p LEFT JOIN produk pr ON pr.produk_id = p.produk_id
         ORDER BY p.tanggal_pesan DESC`
      ),
      pool.query('SELECT * FROM kampus_wisuda ORDER BY tanggal_wisuda'),
      pool.query('SELECT * FROM kompetitor ORDER BY kompetitor_id'),
      pool.query('SELECT wilayah AS label, COUNT(*) AS jumlah FROM pesanan GROUP BY wilayah ORDER BY jumlah DESC'),
      pool.query('SELECT keperluan AS label, COUNT(*) AS jumlah FROM pesanan GROUP BY keperluan ORDER BY jumlah DESC'),
      pool.query('SELECT zona_pengiriman AS label, COUNT(*) AS jumlah FROM pesanan GROUP BY zona_pengiriman ORDER BY jumlah DESC'),
      pool.query(`SELECT pr.nama_produk AS label, COUNT(p.pesanan_id) AS jumlah
                  FROM produk pr LEFT JOIN pesanan p ON p.produk_id = pr.produk_id
                  GROUP BY pr.produk_id, pr.nama_produk ORDER BY jumlah DESC`)
    ]);

    const purposeCounts = Object.fromEntries(keperluanValues.map((purpose) => [purpose, 0]));
    for (const row of byPurpose) purposeCounts[row.label] = Number(row.jumlah);
    const mostPopularPurpose = byPurpose.length ? byPurpose[0].label : null;
    const busiestRegion = byRegion.length ? byRegion[0].label : null;
    res.json({
      produksi: production,
      pesanan: orders,
      kampus_wisuda: campuses,
      kompetitor: competitors,
      statistik: {
        total_pesanan: orders.length,
        wilayah: byRegion.map((row) => ({ ...row, jumlah: Number(row.jumlah) })),
        keperluan: keperluanValues.map((label) => ({ label, jumlah: purposeCounts[label] })),
        zona_pengiriman: byZone.map((row) => ({ ...row, jumlah: Number(row.jumlah) })),
        produk: byProduct.map((row) => ({ ...row, jumlah: Number(row.jumlah) })),
        keperluan_terbanyak: mostPopularPurpose,
        wilayah_terbanyak: busiestRegion
      }
    });
  } catch (error) {
    next(error);
  }
});

router.post('/kompetitor', requireAdmin, async (req, res, next) => {
  try {
    const { nama_kompetitor: name, jenis_usaha: type, alamat: address, latitude, longitude } = req.body;
    if (typeof name !== 'string' || !name.trim()) {
      const error = new Error('Nama kompetitor wajib diisi.');
      error.status = 400;
      throw error;
    }
    const [lat, lng] = validPoint(latitude, longitude);
    const [result] = await pool.execute(
      'INSERT INTO kompetitor (nama_kompetitor, jenis_usaha, alamat, latitude, longitude) VALUES (?, ?, ?, ?, ?)',
      [name.trim().slice(0, 100), type ? String(type).trim().slice(0, 100) : null, address ? String(address).trim().slice(0, 255) : null, lat, lng]
    );
    res.status(201).json({ kompetitor_id: result.insertId, nama_kompetitor: name.trim(), latitude: lat, longitude: lng });
  } catch (error) {
    next(error);
  }
});

router.put('/kompetitor/:id', requireAdmin, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { nama_kompetitor: name, jenis_usaha: type, alamat: address, latitude, longitude } = req.body;
    if (!Number.isInteger(id) || id < 1) {
      const error = new Error('ID kompetitor tidak valid.');
      error.status = 400;
      throw error;
    }
    if (typeof name !== 'string' || !name.trim()) {
      const error = new Error('Nama kompetitor wajib diisi.');
      error.status = 400;
      throw error;
    }
    const [lat, lng] = validPoint(latitude, longitude);
    const [existing] = await pool.execute('SELECT kompetitor_id FROM kompetitor WHERE kompetitor_id = ?', [id]);
    if (!existing.length) return res.status(404).json({ error: 'Kompetitor tidak ditemukan.' });
    await pool.execute(
      'UPDATE kompetitor SET nama_kompetitor = ?, jenis_usaha = ?, alamat = ?, latitude = ?, longitude = ? WHERE kompetitor_id = ?',
      [name.trim().slice(0, 100), type ? String(type).trim().slice(0, 100) : null, address ? String(address).trim().slice(0, 255) : null, lat, lng, id]
    );
    res.json({ kompetitor_id: id, nama_kompetitor: name.trim(), latitude: lat, longitude: lng });
  } catch (error) {
    next(error);
  }
});

router.delete('/kompetitor/:id', requireAdmin, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
      const error = new Error('ID kompetitor tidak valid.');
      error.status = 400;
      throw error;
    }
    const [result] = await pool.execute('DELETE FROM kompetitor WHERE kompetitor_id = ?', [id]);
    if (!result.affectedRows) return res.status(404).json({ error: 'Kompetitor tidak ditemukan.' });
    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

router.post('/kampus', requireAdmin, async (req, res, next) => {
  try {
    const { nama_kampus: name, tanggal_wisuda: graduationDate, keterangan_promo: promo, latitude, longitude } = req.body;
    if (typeof name !== 'string' || !name.trim()) {
      const error = new Error('Nama kampus wajib diisi.');
      error.status = 400;
      throw error;
    }
    const [lat, lng] = validPoint(latitude, longitude);
    if (graduationDate) {
      const parsedDate = new Date(`${graduationDate}T00:00:00.000Z`);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(graduationDate) || Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== graduationDate) {
        const error = new Error('Tanggal wisuda harus berupa tanggal valid berformat YYYY-MM-DD.');
        error.status = 400;
        throw error;
      }
    }
    const [result] = await pool.execute(
      'INSERT INTO kampus_wisuda (nama_kampus, tanggal_wisuda, keterangan_promo, latitude, longitude) VALUES (?, ?, ?, ?, ?)',
      [name.trim().slice(0, 100), graduationDate || null, promo ? String(promo).trim().slice(0, 255) : null, lat, lng]
    );
    res.status(201).json({ kampus_id: result.insertId, nama_kampus: name.trim(), latitude: lat, longitude: lng });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
