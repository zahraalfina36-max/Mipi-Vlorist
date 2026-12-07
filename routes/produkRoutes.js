const express = require('express');
const pool = require('../config/db');
const { requireAdmin } = require('../middleware/auth');

const router = express.Router();
const flowerTypes = ['Kawat Bulu', 'Bunga Artificial', 'Fresh Flower'];

function badRequest(message) {
  const error = new Error(message);
  error.status = 400;
  return error;
}

function readProduct(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw badRequest('Data produk harus berupa objek.');
  }
  const name = typeof body.nama_produk === 'string' ? body.nama_produk.trim() : '';
  const type = body.jenis_bunga;
  const category = typeof body.kategori === 'string' ? body.kategori.trim() : '';
  const price = Number(body.harga);
  const description = typeof body.deskripsi === 'string' ? body.deskripsi.trim() : '';
  const photoUrl = typeof body.gambar_url === 'string' && body.gambar_url.trim()
    ? body.gambar_url.trim()
    : typeof body.foto_url === 'string' ? body.foto_url.trim() : '';
  const photoCredit = typeof body.foto_kredit === 'string' ? body.foto_kredit.trim() : '';

  if (!name || name.length > 100) throw badRequest('Nama produk wajib diisi dan maksimal 100 karakter.');
  if (!flowerTypes.includes(type)) throw badRequest('Jenis bunga tidak valid.');
  if (category.length > 50) throw badRequest('Kategori maksimal 50 karakter.');
  if (!Number.isFinite(price) || price <= 0 || price > 1000000000) throw badRequest('Harga harus lebih dari Rp0 dan maksimal Rp1.000.000.000.');
  if (description.length > 5000) throw badRequest('Deskripsi maksimal 5.000 karakter.');
  if (photoUrl.length > 500 || (photoUrl && !(/^https:\/\/[^\s]+$/i.test(photoUrl) || /^\/?images\/[A-Za-z0-9_-]+\.(?:png|jpe?g|webp|svg)$/i.test(photoUrl)))) {
    throw badRequest('Foto harus berupa URL HTTPS atau path gambar di folder /images/.');
  }
  if (photoCredit.length > 180) throw badRequest('Kredit foto maksimal 180 karakter.');

  return {
    name,
    type,
    category: category || null,
    price,
    description: description || null,
    photoUrl: photoUrl || null,
    photoCredit: photoCredit || null
  };
}

router.get('/', async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT produk_id, nama_produk, jenis_bunga, kategori, harga, deskripsi,
        COALESCE(NULLIF(gambar_url, ''), NULLIF(foto_url, '')) AS gambar_url,
        COALESCE(NULLIF(foto_url, ''), NULLIF(gambar_url, '')) AS foto_url,
        foto_kredit
       FROM produk WHERE aktif = 1 ORDER BY produk_id`
    );
    res.json(rows);
  } catch (error) {
    next(error);
  }
});

router.post('/', requireAdmin, async (req, res, next) => {
  try {
    const product = readProduct(req.body);
    const [result] = await pool.execute(
      'INSERT INTO produk (nama_produk, jenis_bunga, kategori, harga, deskripsi, gambar_url, foto_url, foto_kredit) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [product.name, product.type, product.category, product.price, product.description, product.photoUrl, product.photoUrl, product.photoCredit]
    );
    res.status(201).json({
      produk_id: result.insertId,
      nama_produk: product.name,
      jenis_bunga: product.type,
      kategori: product.category,
      harga: product.price,
      deskripsi: product.description,
      gambar_url: product.photoUrl,
      foto_url: product.photoUrl,
      foto_kredit: product.photoCredit
    });
  } catch (error) {
    next(error);
  }
});

router.put('/:id', requireAdmin, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) throw badRequest('ID produk tidak valid.');
    const product = readProduct(req.body);
    const [existing] = await pool.execute('SELECT produk_id FROM produk WHERE produk_id = ?', [id]);
    if (!existing.length) return res.status(404).json({ error: 'Produk tidak ditemukan.' });

    await pool.execute(
      'UPDATE produk SET nama_produk = ?, jenis_bunga = ?, kategori = ?, harga = ?, deskripsi = ?, gambar_url = ?, foto_url = ?, foto_kredit = ? WHERE produk_id = ?',
      [product.name, product.type, product.category, product.price, product.description, product.photoUrl, product.photoUrl, product.photoCredit, id]
    );
    res.json({
      produk_id: id,
      nama_produk: product.name,
      jenis_bunga: product.type,
      kategori: product.category,
      harga: product.price,
      deskripsi: product.description,
      gambar_url: product.photoUrl,
      foto_url: product.photoUrl,
      foto_kredit: product.photoCredit
    });
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', requireAdmin, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) throw badRequest('ID produk tidak valid.');
    const [result] = await pool.execute('DELETE FROM produk WHERE produk_id = ?', [id]);
    if (!result.affectedRows) return res.status(404).json({ error: 'Produk tidak ditemukan.' });
    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

module.exports = router;
