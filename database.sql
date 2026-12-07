CREATE DATABASE IF NOT EXISTS mipi_vlorist_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
USE mipi_vlorist_db;

CREATE TABLE IF NOT EXISTS lokasi_produksi (
  produksi_id INT AUTO_INCREMENT PRIMARY KEY,
  nama_tempat VARCHAR(100) NOT NULL,
  alamat VARCHAR(255) NOT NULL,
  latitude DECIMAL(10,8) NOT NULL,
  longitude DECIMAL(11,8) NOT NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS produk (
  produk_id INT AUTO_INCREMENT PRIMARY KEY,
  nama_produk VARCHAR(100) NOT NULL,
  jenis_bunga VARCHAR(40) NOT NULL DEFAULT 'Kawat Bulu',
  kategori VARCHAR(50),
  harga DECIMAL(10,2) NOT NULL,
  deskripsi TEXT,
  aktif TINYINT(1) NOT NULL DEFAULT 1,
  gambar_url VARCHAR(500),
  foto_url VARCHAR(500),
  foto_kredit VARCHAR(180)
) ENGINE=InnoDB;

SET @jenis_bunga_exists = (
  SELECT COUNT(*)
  FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'produk'
    AND COLUMN_NAME = 'jenis_bunga'
);
SET @jenis_bunga_migration = IF(
  @jenis_bunga_exists = 0,
  'ALTER TABLE produk ADD COLUMN jenis_bunga VARCHAR(40) NOT NULL DEFAULT ''Kawat Bulu'' AFTER nama_produk',
  'SELECT 1'
);
PREPARE jenis_bunga_statement FROM @jenis_bunga_migration;
EXECUTE jenis_bunga_statement;
DEALLOCATE PREPARE jenis_bunga_statement;

SET @foto_url_exists = (
  SELECT COUNT(*)
  FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'produk'
    AND COLUMN_NAME = 'foto_url'
);
SET @foto_url_migration = IF(
  @foto_url_exists = 0,
  'ALTER TABLE produk ADD COLUMN foto_url VARCHAR(500) AFTER deskripsi',
  'SELECT 1'
);
PREPARE foto_url_statement FROM @foto_url_migration;
EXECUTE foto_url_statement;
DEALLOCATE PREPARE foto_url_statement;

SET @gambar_url_exists = (
  SELECT COUNT(*)
  FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'produk'
    AND COLUMN_NAME = 'gambar_url'
);
SET @gambar_url_migration = IF(
  @gambar_url_exists = 0,
  'ALTER TABLE produk ADD COLUMN gambar_url VARCHAR(500) AFTER deskripsi',
  'SELECT 1'
);
PREPARE gambar_url_statement FROM @gambar_url_migration;
EXECUTE gambar_url_statement;
DEALLOCATE PREPARE gambar_url_statement;

SET @produk_aktif_exists = (
  SELECT COUNT(*)
  FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'produk'
    AND COLUMN_NAME = 'aktif'
);
SET @produk_aktif_migration = IF(
  @produk_aktif_exists = 0,
  'ALTER TABLE produk ADD COLUMN aktif TINYINT(1) NOT NULL DEFAULT 1 AFTER deskripsi',
  'SELECT 1'
);
PREPARE produk_aktif_statement FROM @produk_aktif_migration;
EXECUTE produk_aktif_statement;
DEALLOCATE PREPARE produk_aktif_statement;

SET @foto_kredit_exists = (
  SELECT COUNT(*)
  FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'produk'
    AND COLUMN_NAME = 'foto_kredit'
);
SET @foto_kredit_migration = IF(
  @foto_kredit_exists = 0,
  'ALTER TABLE produk ADD COLUMN foto_kredit VARCHAR(180) AFTER foto_url',
  'SELECT 1'
);
PREPARE foto_kredit_statement FROM @foto_kredit_migration;
EXECUTE foto_kredit_statement;
DEALLOCATE PREPARE foto_kredit_statement;

CREATE TABLE IF NOT EXISTS pesanan (
  pesanan_id INT AUTO_INCREMENT PRIMARY KEY,
  kode_pelanggan VARCHAR(20),
  nama_pelanggan VARCHAR(100) NOT NULL,
  nomor_wa VARCHAR(20),
  produk_id INT,
  jumlah INT NOT NULL DEFAULT 1,
  keperluan ENUM('Wisuda', 'Ulang Tahun', 'Anniversary', 'Hadiah Lainnya') NOT NULL,
  wilayah ENUM('Sekitar Kampus', 'Area Kos', 'Pusat Kota', 'Lainnya') NOT NULL,
  catatan_custom TEXT,
  alamat_pengiriman VARCHAR(255),
  latitude DECIMAL(10,8) NOT NULL,
  longitude DECIMAL(11,8) NOT NULL,
  jarak_km DECIMAL(6,2),
  zona_pengiriman ENUM('Area Dekat (0-3 km)', 'Area Sedang (3-7 km)', 'Area Jauh (7-10 km)', 'Luar Zona (>10 km)'),
  ongkir DECIMAL(10,2),
  total_harga DECIMAL(10,2),
  metode_pembayaran VARCHAR(100),
  bukti_pembayaran VARCHAR(255),
  status_pembayaran ENUM('Menunggu Verifikasi', 'Lunas / Terverifikasi', 'Ditolak')
    NOT NULL DEFAULT 'Menunggu Verifikasi',
  status_pesanan ENUM('Pre-Order', 'Diproses', 'Siap Kirim', 'Selesai') NOT NULL DEFAULT 'Pre-Order',
  tanggal_pesan TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_pesanan_produk FOREIGN KEY (produk_id)
    REFERENCES produk (produk_id) ON UPDATE CASCADE ON DELETE SET NULL,
  INDEX idx_pesanan_filter (wilayah, keperluan, status_pesanan),
  INDEX idx_pesanan_tanggal (tanggal_pesan)
) ENGINE=InnoDB;

SET @metode_pembayaran_exists = (
  SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'pesanan' AND COLUMN_NAME = 'metode_pembayaran'
);
SET @metode_pembayaran_migration = IF(
  @metode_pembayaran_exists = 0,
  'ALTER TABLE pesanan ADD COLUMN metode_pembayaran VARCHAR(100)',
  'ALTER TABLE pesanan MODIFY COLUMN metode_pembayaran VARCHAR(100)'
);
PREPARE metode_pembayaran_statement FROM @metode_pembayaran_migration;
EXECUTE metode_pembayaran_statement;
DEALLOCATE PREPARE metode_pembayaran_statement;

SET @bukti_pembayaran_exists = (
  SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'pesanan' AND COLUMN_NAME = 'bukti_pembayaran'
);
SET @bukti_pembayaran_migration = IF(
  @bukti_pembayaran_exists = 0,
  'ALTER TABLE pesanan ADD COLUMN bukti_pembayaran VARCHAR(255)',
  'SELECT 1'
);
PREPARE bukti_pembayaran_statement FROM @bukti_pembayaran_migration;
EXECUTE bukti_pembayaran_statement;
DEALLOCATE PREPARE bukti_pembayaran_statement;

SET @status_pembayaran_exists = (
  SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'pesanan' AND COLUMN_NAME = 'status_pembayaran'
);
SET @status_pembayaran_migration = IF(
  @status_pembayaran_exists = 0,
  'ALTER TABLE pesanan ADD COLUMN status_pembayaran ENUM(''Menunggu Verifikasi'', ''Lunas / Terverifikasi'', ''Ditolak'') NOT NULL DEFAULT ''Menunggu Verifikasi''',
  'SELECT 1'
);
PREPARE status_pembayaran_statement FROM @status_pembayaran_migration;
EXECUTE status_pembayaran_statement;
DEALLOCATE PREPARE status_pembayaran_statement;

CREATE TABLE IF NOT EXISTS kampus_wisuda (
  kampus_id INT AUTO_INCREMENT PRIMARY KEY,
  nama_kampus VARCHAR(100) NOT NULL,
  tanggal_wisuda DATE,
  keterangan_promo VARCHAR(255),
  latitude DECIMAL(10,8) NOT NULL,
  longitude DECIMAL(11,8) NOT NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS kompetitor (
  kompetitor_id INT AUTO_INCREMENT PRIMARY KEY,
  nama_kompetitor VARCHAR(100) NOT NULL,
  jenis_usaha VARCHAR(100),
  alamat VARCHAR(255),
  latitude DECIMAL(10,8) NOT NULL,
  longitude DECIMAL(11,8) NOT NULL
) ENGINE=InnoDB;

INSERT IGNORE INTO lokasi_produksi (produksi_id, nama_tempat, alamat, latitude, longitude) VALUES
(1, 'Rumah Produksi Mipi Vlorist', 'Balunijuk, Merawang, Kabupaten Bangka, Kepulauan Bangka Belitung', -2.11800000, 106.10500000);

UPDATE produk
SET aktif = 0
WHERE nama_produk IN (
  'Buket Wisuda Kawat Bulu',
  'Buket Ulang Tahun Pastel',
  'Buket Anniversary Rose Chenille',
  'Mini Bouquet Hemat',
  'Buket Satu Tangkai',
  'Buket Custom + Boneka & Kartu Ucapan',
  'Buket Artificial Pastel',
  'Buket Wisuda Artificial Premium',
  'Fresh Flower Bouquet Pastel',
  'Fresh Rose Bouquet',
  'Artificial Daisy Garden',
  'Buket Mawar Artificial Premium',
  'Fresh Daisy & Baby Breath',
  'Fresh Sunflower Bouquet',
  'Thumbelina Buket Bunga Warna Warni Jute Kado Ulang Tahun Wisuda'
);

UPDATE produk SET
  jenis_bunga = 'Bunga Artificial', kategori = 'Bunga Artificial', harga = 150000,
  deskripsi = 'Buket bunga artificial model Thumbelina ukuran besar estetik, awet dan cocok untuk hadiah wisuda maupun ulang tahun.',
  gambar_url = '/images/artificial-thumbelina.jpg', foto_url = '/images/artificial-thumbelina.jpg', aktif = 1
WHERE nama_produk = 'Thumbelina Bouquet (Artificial)';
INSERT INTO produk (nama_produk, jenis_bunga, kategori, harga, deskripsi, gambar_url, foto_url, aktif)
SELECT 'Thumbelina Bouquet (Artificial)', 'Bunga Artificial', 'Bunga Artificial', 150000,
  'Buket bunga artificial model Thumbelina ukuran besar estetik, awet dan cocok untuk hadiah wisuda maupun ulang tahun.',
  '/images/artificial-thumbelina.jpg', '/images/artificial-thumbelina.jpg', 1
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM produk WHERE nama_produk = 'Thumbelina Bouquet (Artificial)');

UPDATE produk SET
  jenis_bunga = 'Bunga Artificial', kategori = 'Bunga Artificial', harga = 100000,
  deskripsi = 'Rangkaian buket bunga lily artificial elegan dengan wrapping premium, tahan lama dan tidak mudah layu.',
  gambar_url = '/images/artificial-lily.jpg', foto_url = '/images/artificial-lily.jpg', aktif = 1
WHERE nama_produk = 'Lily Bouquet (Artificial)';
INSERT INTO produk (nama_produk, jenis_bunga, kategori, harga, deskripsi, gambar_url, foto_url, aktif)
SELECT 'Lily Bouquet (Artificial)', 'Bunga Artificial', 'Bunga Artificial', 100000,
  'Rangkaian buket bunga lily artificial elegan dengan wrapping premium, tahan lama dan tidak mudah layu.',
  '/images/artificial-lily.jpg', '/images/artificial-lily.jpg', 1
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM produk WHERE nama_produk = 'Lily Bouquet (Artificial)');

UPDATE produk SET
  jenis_bunga = 'Bunga Artificial', kategori = 'Bunga Artificial', harga = 90000,
  deskripsi = 'Buket bunga matahari artificial cerah penuh semangat, pilihan favorit untuk hadiah sidang dan wisuda.',
  gambar_url = '/images/artificial-sunflower.jpg', foto_url = '/images/artificial-sunflower.jpg', aktif = 1
WHERE nama_produk = 'Sunflower Bouquet (Artificial)';
INSERT INTO produk (nama_produk, jenis_bunga, kategori, harga, deskripsi, gambar_url, foto_url, aktif)
SELECT 'Sunflower Bouquet (Artificial)', 'Bunga Artificial', 'Bunga Artificial', 90000,
  'Buket bunga matahari artificial cerah penuh semangat, pilihan favorit untuk hadiah sidang dan wisuda.',
  '/images/artificial-sunflower.jpg', '/images/artificial-sunflower.jpg', 1
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM produk WHERE nama_produk = 'Sunflower Bouquet (Artificial)');

UPDATE produk SET
  jenis_bunga = 'Bunga Artificial', kategori = 'Bunga Artificial', harga = 85000,
  deskripsi = 'Buket bunga krisan artificial lembut dengan perpaduan warna pastel yang manis untuk sahabat atau pasangan.',
  gambar_url = '/images/artificial-krisan.jpg', foto_url = '/images/artificial-krisan.jpg', aktif = 1
WHERE nama_produk = 'Krisan Bouquet (Artificial)';
INSERT INTO produk (nama_produk, jenis_bunga, kategori, harga, deskripsi, gambar_url, foto_url, aktif)
SELECT 'Krisan Bouquet (Artificial)', 'Bunga Artificial', 'Bunga Artificial', 85000,
  'Buket bunga krisan artificial lembut dengan perpaduan warna pastel yang manis untuk sahabat atau pasangan.',
  '/images/artificial-krisan.jpg', '/images/artificial-krisan.jpg', 1
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM produk WHERE nama_produk = 'Krisan Bouquet (Artificial)');

UPDATE produk SET
  jenis_bunga = 'Kawat Bulu', kategori = 'Kawat Bulu', harga = 70000,
  deskripsi = 'Buket bunga lily handmade dari kawat bulu (chenille stem) bertekstur lembut, bisa disimpan selamanya sebagai pajangan.',
  gambar_url = '/images/kawat-lily.jpg', foto_url = '/images/kawat-lily.jpg', aktif = 1
WHERE nama_produk = 'Lily Kawat Bulu (Chenille Stem)';
INSERT INTO produk (nama_produk, jenis_bunga, kategori, harga, deskripsi, gambar_url, foto_url, aktif)
SELECT 'Lily Kawat Bulu (Chenille Stem)', 'Kawat Bulu', 'Kawat Bulu', 70000,
  'Buket bunga lily handmade dari kawat bulu (chenille stem) bertekstur lembut, bisa disimpan selamanya sebagai pajangan.',
  '/images/kawat-lily.jpg', '/images/kawat-lily.jpg', 1
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM produk WHERE nama_produk = 'Lily Kawat Bulu (Chenille Stem)');

UPDATE produk SET
  jenis_bunga = 'Kawat Bulu', kategori = 'Kawat Bulu', harga = 80000,
  deskripsi = 'Buket sedang model Thumbelina dari kawat bulu handmade, praktis, lucu, dan ramah di kantong mahasiswa.',
  gambar_url = '/images/kawat-thumbelina.jpg', foto_url = '/images/kawat-thumbelina.jpg', aktif = 1
WHERE nama_produk = 'Thumbelina Kawat Bulu (Chenille Stem)';
INSERT INTO produk (nama_produk, jenis_bunga, kategori, harga, deskripsi, gambar_url, foto_url, aktif)
SELECT 'Thumbelina Kawat Bulu (Chenille Stem)', 'Kawat Bulu', 'Kawat Bulu', 80000,
  'Buket sedang model Thumbelina dari kawat bulu handmade, praktis, lucu, dan ramah di kantong mahasiswa.',
  '/images/kawat-thumbelina.jpg', '/images/kawat-thumbelina.jpg', 1
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM produk WHERE nama_produk = 'Thumbelina Kawat Bulu (Chenille Stem)');

UPDATE produk SET
  jenis_bunga = 'Kawat Bulu', kategori = 'Kawat Bulu', harga = 75000,
  deskripsi = 'Buket bunga mawar handmade dari kawat bulu (chenille stem) lembut dengan wrapping premium, awet selamanya dan cocok untuk hadiah wisuda maupun ulang tahun.',
  gambar_url = '/images/kawat-rose.jpg', foto_url = '/images/kawat-rose.jpg', aktif = 1
WHERE nama_produk = 'Rose Kawat Bulu (Chenille Stem)';
INSERT INTO produk (nama_produk, jenis_bunga, kategori, harga, deskripsi, gambar_url, foto_url, aktif)
SELECT 'Rose Kawat Bulu (Chenille Stem)', 'Kawat Bulu', 'Kawat Bulu', 75000,
  'Buket bunga mawar handmade dari kawat bulu (chenille stem) lembut dengan wrapping premium, awet selamanya dan cocok untuk hadiah wisuda maupun ulang tahun.',
  '/images/kawat-rose.jpg', '/images/kawat-rose.jpg', 1
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM produk WHERE nama_produk = 'Rose Kawat Bulu (Chenille Stem)');

INSERT IGNORE INTO kampus_wisuda (kampus_id, nama_kampus, tanggal_wisuda, keterangan_promo, latitude, longitude) VALUES
(1, 'Universitas Bangka Belitung (UBB)', '2027-03-20', 'Pantau pengumuman resmi; buka pre-order 2-3 minggu sebelum wisuda.', -2.07150000, 106.08780000),
(2, 'Poltekkes Kemenkes Pangkalpinang', '2027-04-15', 'Promosi buket wisuda dan layanan antar ke area kampus.', -2.11940000, 106.10890000),
(3, 'IAIN Syaikh Abdurrahman Siddik Bangka Belitung', '2027-05-10', 'Tawarkan paket wisuda dan pemesanan kolektif kelas.', -2.07870000, 106.11250000),
(4, 'Universitas Muhammadiyah Bangka Belitung', '2027-06-05', 'Siapkan katalog wisuda dan titik temu pengantaran.', -2.12630000, 106.11170000);

INSERT IGNORE INTO kompetitor (kompetitor_id, nama_kompetitor, jenis_usaha, alamat, latitude, longitude) VALUES
(1, 'Florist Pangkalpinang', 'Toko bunga dan buket', 'Jl. Jenderal Sudirman, Pangkalpinang', -2.12880000, 106.11650000),
(2, 'Bunga Kita', 'Florist dan dekorasi', 'Jl. Depati Hamzah, Pangkalpinang', -2.14050000, 106.11970000),
(3, 'Kado Cantik Babel', 'Hadiah dan buket', 'Area Kampus UBB, Balunijuk', -2.06920000, 106.09010000),
(4, 'Bloom House', 'Toko bunga', 'Jl. Ahmad Yani, Pangkalpinang', -2.12180000, 106.10580000);

INSERT IGNORE INTO pesanan
(pesanan_id, kode_pelanggan, nama_pelanggan, nomor_wa, produk_id, jumlah, keperluan, wilayah, catatan_custom, alamat_pengiriman, latitude, longitude, jarak_km, zona_pengiriman, ongkir, total_harga, metode_pembayaran, status_pesanan)
VALUES
(1, 'P001', 'Alya Putri', '6281200000001', 1, 1, 'Wisuda', 'Sekitar Kampus', 'Bunga warna sage dan wrap cream.', 'Area Universitas Bangka Belitung, Balunijuk', -2.07150000, 106.08780000, 5.51, 'Area Sedang (3-7 km)', 10000, 95000, 'Transfer Bank', 'Pre-Order'),
(2, 'P002', 'Nadia Safitri', '6281200000002', 2, 1, 'Ulang Tahun', 'Area Kos', 'Nuansa pink pastel, kartu: Selamat ulang tahun.', 'Area kos Balunijuk', -2.07900000, 106.09800000, 4.41, 'Area Sedang (3-7 km)', 10000, 105000, 'QRIS', 'Diproses'),
(3, 'P003', 'Rizky Amelia', '6281200000003', 3, 1, 'Anniversary', 'Pusat Kota', 'Mawar merah muda dengan pita putih.', 'Pusat Kota Pangkalpinang', -2.13100000, 106.11600000, 1.89, 'Area Dekat (0-3 km)', 5000, 130000, 'Transfer Bank', 'Siap Kirim'),
(4, 'P004', 'Dina Maharani', '6281200000004', 4, 2, 'Hadiah Lainnya', 'Lainnya', 'Dua mini bouquet warna ungu.', 'Merawang, Bangka', -2.10300000, 106.10200000, 1.70, 'Area Dekat (0-3 km)', 5000, 55000, 'Tunai', 'Selesai'),
(5, 'P005', 'Fajar Pratama', '6281200000005', 5, 1, 'Ulang Tahun', 'Pusat Kota', 'Bunga matahari satu tangkai.', 'Gir yang, Pangkalpinang', -2.12800000, 106.10900000, 1.20, 'Area Dekat (0-3 km)', 5000, 40000, 'QRIS', 'Pre-Order'),
(6, 'P006', 'Siti Rahma', '6281200000006', 6, 1, 'Wisuda', 'Sekitar Kampus', 'Warna lavender, boneka beruang kecil.', 'Balunijuk dekat kampus', -2.06600000, 106.09400000, 5.91, 'Area Sedang (3-7 km)', 10000, 160000, 'Transfer Bank', 'Diproses'),
(7, 'P007', 'Bima Saputra', '6281200000007', 1, 1, 'Wisuda', 'Area Kos', 'Wrap hitam dan emas.', 'Air Itam, Pangkalpinang', -2.15300000, 106.13200000, 4.91, 'Area Sedang (3-7 km)', 10000, 95000, 'Tunai', 'Pre-Order'),
(8, 'P008', 'Citra Lestari', '6281200000008', 2, 1, 'Ulang Tahun', 'Lainnya', 'Warna peach dan kartu ucapan.', 'Selindung, Pangkalpinang', -2.10100000, 106.07900000, 3.45, 'Area Sedang (3-7 km)', 10000, 105000, 'QRIS', 'Selesai'),
(9, 'P009', 'Yoga Kurniawan', '6281200000009', 3, 1, 'Anniversary', 'Pusat Kota', 'Mawar merah dengan wrap kraft.', 'Kota Pangkalpinang', -2.13700000, 106.12300000, 2.91, 'Area Dekat (0-3 km)', 5000, 130000, 'Transfer Bank', 'Siap Kirim'),
(10, 'P010', 'Maya Anindita', '6281200000010', 4, 3, 'Hadiah Lainnya', 'Sekitar Kampus', 'Warna campur untuk teman satu kelas.', 'Balunijuk', -2.07300000, 106.10600000, 5.01, 'Area Sedang (3-7 km)', 10000, 85000, 'Tunai', 'Pre-Order');
