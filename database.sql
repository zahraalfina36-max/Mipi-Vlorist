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
  metode_pembayaran VARCHAR(50),
  status_pesanan ENUM('Pre-Order', 'Diproses', 'Siap Kirim', 'Selesai') NOT NULL DEFAULT 'Pre-Order',
  tanggal_pesan TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_pesanan_produk FOREIGN KEY (produk_id)
    REFERENCES produk (produk_id) ON UPDATE CASCADE ON DELETE SET NULL,
  INDEX idx_pesanan_filter (wilayah, keperluan, status_pesanan),
  INDEX idx_pesanan_tanggal (tanggal_pesan)
) ENGINE=InnoDB;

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

INSERT IGNORE INTO produk (produk_id, nama_produk, jenis_bunga, kategori, harga, deskripsi) VALUES
(1, 'Buket Wisuda Kawat Bulu', 'Kawat Bulu', 'Wisuda', 85000, 'Buket chenille stem warna pilihan, cocok untuk hadiah wisuda.'),
(2, 'Buket Ulang Tahun Pastel', 'Kawat Bulu', 'Ulang Tahun', 95000, 'Rangkaian warna pastel dengan kartu ucapan personal.'),
(3, 'Buket Anniversary Rose Chenille', 'Kawat Bulu', 'Anniversary', 125000, 'Buket mawar kawat bulu dengan wrapping premium.'),
(4, 'Mini Bouquet Hemat', 'Kawat Bulu', 'Mini Bouquet', 25000, 'Buket mungil untuk hadiah sederhana dan manis.'),
(5, 'Buket Satu Tangkai', 'Kawat Bulu', 'Mini Bouquet', 35000, 'Satu bunga chenille stem pilihan dalam kemasan minimalis.'),
(6, 'Buket Custom + Boneka & Kartu Ucapan', 'Kawat Bulu', 'Custom', 150000, 'Buket sesuai warna dan ukuran pilihan, termasuk boneka dan kartu ucapan.'),
(7, 'Buket Artificial Pastel', 'Bunga Artificial', 'Ulang Tahun', 75000, 'Buket bunga artificial warna pastel yang tahan lama dan mudah dirawat.'),
(8, 'Buket Wisuda Artificial Premium', 'Bunga Artificial', 'Wisuda', 125000, 'Rangkaian bunga artificial premium dengan wrapping pilihan.'),
(9, 'Fresh Flower Bouquet Pastel', 'Fresh Flower', 'Ulang Tahun', 135000, 'Rangkaian bunga segar bernuansa pastel; jenis bunga mengikuti ketersediaan harian.'),
(10, 'Fresh Rose Bouquet', 'Fresh Flower', 'Anniversary', 150000, 'Buket mawar segar pilihan dengan kartu ucapan personal.'),
(11, 'Artificial Daisy Garden', 'Bunga Artificial', 'Mini Bouquet', 65000, 'Rangkaian daisy artificial ceria dalam wrapping warna pilihan.'),
(12, 'Buket Mawar Artificial Premium', 'Bunga Artificial', 'Anniversary', 120000, 'Buket mawar artificial premium yang tahan lama untuk hadiah spesial.'),
(13, 'Fresh Daisy & Baby Breath', 'Fresh Flower', 'Hadiah Lainnya', 115000, 'Daisy dan baby breath segar; komposisi mengikuti stok bunga harian.'),
(14, 'Fresh Sunflower Bouquet', 'Fresh Flower', 'Ulang Tahun', 130000, 'Buket bunga matahari segar bernuansa cerah dengan wrapping pilihan.');

UPDATE produk
SET gambar_url = CASE nama_produk
  WHEN 'Buket Wisuda Kawat Bulu' THEN 'https://images.unsplash.com/photo-1490750967868-88aa4486c946?auto=format&fit=crop&w=900&h=900&q=85'
  WHEN 'Buket Ulang Tahun Pastel' THEN 'https://images.unsplash.com/photo-1520763185298-1b434c919102?auto=format&fit=crop&w=900&h=900&q=85'
  WHEN 'Buket Anniversary Rose Chenille' THEN 'https://images.unsplash.com/photo-1525310072745-f49212b5ac6d?auto=format&fit=crop&w=900&h=900&q=85'
  WHEN 'Mini Bouquet Hemat' THEN 'https://images.unsplash.com/photo-1494337095615-b5f370aad75f?auto=format&fit=crop&w=900&h=900&q=85'
  WHEN 'Buket Satu Tangkai' THEN 'https://images.unsplash.com/photo-1518895949257-7621c3c786d7?auto=format&fit=crop&w=900&h=900&q=85'
  WHEN 'Buket Custom + Boneka & Kartu Ucapan' THEN 'https://images.unsplash.com/photo-1526045478516-99145907023c?auto=format&fit=crop&w=900&h=900&q=85'
  WHEN 'Buket Artificial Pastel' THEN 'https://images.unsplash.com/photo-1487530811176-3780de880c2d?auto=format&fit=crop&w=900&h=900&q=85'
  WHEN 'Buket Wisuda Artificial Premium' THEN 'https://images.unsplash.com/photo-1523438885200-e635ba2c371e?auto=format&fit=crop&w=900&h=900&q=85'
  WHEN 'Artificial Daisy Garden' THEN 'https://images.unsplash.com/photo-1468327768560-75b778cbb551?auto=format&fit=crop&w=900&h=900&q=85'
  WHEN 'Buket Mawar Artificial Premium' THEN 'https://images.unsplash.com/photo-1457089328109-e5d9bd499191?auto=format&fit=crop&w=900&h=900&q=85'
  WHEN 'Fresh Flower Bouquet Pastel' THEN 'https://images.unsplash.com/photo-1494972308805-463bc619d34e?auto=format&fit=crop&w=900&h=900&q=85'
  WHEN 'Fresh Rose Bouquet' THEN 'https://images.unsplash.com/photo-1519378058457-4c29a0a2efac?auto=format&fit=crop&w=900&h=900&q=85'
  WHEN 'Fresh Daisy & Baby Breath' THEN 'https://images.unsplash.com/photo-1563241527-3004b7be0ffd?auto=format&fit=crop&w=900&h=900&q=85'
  WHEN 'Fresh Sunflower Bouquet' THEN 'https://images.unsplash.com/photo-1531058020387-3be344556be6?auto=format&fit=crop&w=900&h=900&q=85'
  ELSE gambar_url
END
WHERE gambar_url IS NULL OR gambar_url = '';

INSERT INTO produk
(nama_produk, jenis_bunga, kategori, harga, deskripsi, gambar_url, foto_url, foto_kredit)
SELECT
  'Thumbelina Buket Bunga Warna Warni Jute Kado Ulang Tahun Wisuda',
  'Bunga Artificial',
  'Ulang Tahun/Wisuda',
  89000,
  '✨ Buket Bunga Warna Warni ✨ Buket bunga warna-warni dari bunga plastik yang tidak layu, dibungkus jute untuk tampilan alami dan elegan. Cocok sebagai kado ulang tahun atau wisuda. Ukuran 30 x 45 cm. Desain menarik untuk momen spesial; warna dan komposisi mengikuti ketersediaan.',
  'https://images.unsplash.com/photo-1783345531785-fb5a1132a939?auto=format&fit=crop&w=960&q=84',
  'https://images.unsplash.com/photo-1783345531785-fb5a1132a939?auto=format&fit=crop&w=960&q=84',
  'Foto referensi oleh Boris Izmaylov / Unsplash; bukan foto aktual produk.'
FROM DUAL
WHERE NOT EXISTS (
  SELECT 1 FROM produk
  WHERE nama_produk = 'Thumbelina Buket Bunga Warna Warni Jute Kado Ulang Tahun Wisuda'
);

UPDATE produk
SET gambar_url = COALESCE(
  NULLIF(gambar_url, ''),
  NULLIF(foto_url, ''),
  'https://images.unsplash.com/photo-1783345531785-fb5a1132a939?auto=format&fit=crop&w=960&q=84'
)
WHERE nama_produk = 'Thumbelina Buket Bunga Warna Warni Jute Kado Ulang Tahun Wisuda';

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
