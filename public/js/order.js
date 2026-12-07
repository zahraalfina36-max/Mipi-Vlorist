const API_BASE = '/api';
let production = { latitude: -2.118, longitude: 106.105 };
let WHATSAPP_NUMBER = '6283839393416';
const formatter = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 });

const FALLBACK_PRODUCTS = [
  { produk_id: 1, nama_produk: 'Thumbelina Bouquet (Artificial)', jenis_bunga: 'Bunga Artificial', kategori: 'Bunga Artificial', harga: 150000, deskripsi: 'Buket bunga artificial model Thumbelina ukuran besar estetik, awet dan cocok untuk hadiah wisuda maupun ulang tahun.', gambar_url: '/images/artificial-thumbelina.jpg' },
  { produk_id: 2, nama_produk: 'Lily Bouquet (Artificial)', jenis_bunga: 'Bunga Artificial', kategori: 'Bunga Artificial', harga: 100000, deskripsi: 'Rangkaian buket bunga lily artificial elegan dengan wrapping premium, tahan lama dan tidak mudah layu.', gambar_url: '/images/artificial-lily.jpg' },
  { produk_id: 3, nama_produk: 'Sunflower Bouquet (Artificial)', jenis_bunga: 'Bunga Artificial', kategori: 'Bunga Artificial', harga: 90000, deskripsi: 'Buket bunga matahari artificial cerah penuh semangat, pilihan favorit untuk hadiah sidang dan wisuda.', gambar_url: '/images/artificial-sunflower.jpg' },
  { produk_id: 4, nama_produk: 'Krisan Bouquet (Artificial)', jenis_bunga: 'Bunga Artificial', kategori: 'Bunga Artificial', harga: 85000, deskripsi: 'Buket bunga krisan artificial lembut dengan perpaduan warna pastel yang manis untuk sahabat atau pasangan.', gambar_url: '/images/artificial-krisan.jpg' },
  { produk_id: 5, nama_produk: 'Lily Kawat Bulu (Chenille Stem)', jenis_bunga: 'Kawat Bulu', kategori: 'Kawat Bulu', harga: 70000, deskripsi: 'Buket bunga lily handmade dari kawat bulu (chenille stem) bertekstur lembut, bisa disimpan selamanya sebagai pajangan.', gambar_url: '/images/kawat-lily.jpg' },
  { produk_id: 6, nama_produk: 'Thumbelina Kawat Bulu (Chenille Stem)', jenis_bunga: 'Kawat Bulu', kategori: 'Kawat Bulu', harga: 80000, deskripsi: 'Buket sedang model Thumbelina dari kawat bulu handmade, praktis, lucu, dan ramah di kantong mahasiswa.', gambar_url: '/images/kawat-thumbelina.jpg' },
  { produk_id: 7, nama_produk: 'Rose Kawat Bulu (Chenille Stem)', jenis_bunga: 'Kawat Bulu', kategori: 'Kawat Bulu', harga: 75000, deskripsi: 'Buket bunga mawar handmade dari kawat bulu (chenille stem) lembut dengan wrapping premium, awet selamanya dan cocok untuk hadiah wisuda maupun ulang tahun.', gambar_url: '/images/kawat-rose.jpg' }
];

let products = FALLBACK_PRODUCTS;
let campuses = [];
let currentFlowerFilter = 'all';
let selectedCoordinates = null;
let destinationMarker = null;
let orderMap;
let productionLayer;
let paymentPreviewUrl = null;

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[character]));
}

function showFeedback(message, isSuccess) {
  const feedback = document.getElementById('order-feedback');
  feedback.textContent = message;
  feedback.classList.toggle('success', Boolean(isSuccess));
}

function calculateDistanceKm(lat1, lng1, lat2, lng2) {
  const toRadians = (degrees) => degrees * Math.PI / 180;
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2
    + Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function deliveryFor(distance) {
  if (distance <= 3) return { zone: 'Area Dekat (0-3 km)', fee: 5000 };
  if (distance <= 7) return { zone: 'Area Sedang (3-7 km)', fee: 10000 };
  if (distance <= 10) return { zone: 'Area Jauh (7-10 km)', fee: 15000 };
  return { zone: 'Luar Zona (>10 km)', fee: 25000 };
}

function selectedProduct() {
  const productId = Number(document.getElementById('produk_id').value);
  return products.find((product) => product.produk_id === productId);
}

function getFlowerType(product) {
  return product.jenis_bunga || 'Kawat Bulu';
}

function updateSummary() {
  const product = selectedProduct();
  const quantity = Math.max(1, Number(document.getElementById('jumlah').value) || 1);
  const fee = selectedCoordinates
    ? deliveryFor(calculateDistanceKm(production.latitude, production.longitude, selectedCoordinates.latitude, selectedCoordinates.longitude)).fee
    : 0;
  const subtotal = product ? Number(product.harga) * quantity : 0;
  document.getElementById('summary-product').textContent = product ? formatter.format(product.harga) : 'Pilih produk';
  document.getElementById('summary-quantity').textContent = `${quantity} item`;
  document.getElementById('summary-shipping').textContent = formatter.format(fee);
  document.getElementById('summary-total').textContent = formatter.format(subtotal + fee);
  document.getElementById('payment-total').textContent = formatter.format(subtotal + fee);
}

function updatePaymentPreview(event) {
  const input = event.currentTarget;
  const preview = document.getElementById('payment-proof-preview');
  const file = input.files[0];
  input.setCustomValidity(file && file.size > 5 * 1024 * 1024 ? 'Ukuran bukti pembayaran maksimal 5 MB.' : '');
  if (paymentPreviewUrl) URL.revokeObjectURL(paymentPreviewUrl);
  paymentPreviewUrl = null;
  if (!file || file.size > 5 * 1024 * 1024) {
    preview.hidden = true;
    preview.removeAttribute('src');
    return;
  }
  paymentPreviewUrl = URL.createObjectURL(file);
  preview.src = paymentPreviewUrl;
  preview.hidden = false;
}

function chooseLocation(latitude, longitude, label) {
  if (!orderMap) {
    showFeedback('Peta pengiriman sedang tidak tersedia. Coba muat ulang halaman.', false);
    return;
  }
  selectedCoordinates = { latitude: Number(latitude), longitude: Number(longitude), label: label || 'Titik pengiriman' };
  document.getElementById('latitude').value = selectedCoordinates.latitude.toFixed(8);
  document.getElementById('longitude').value = selectedCoordinates.longitude.toFixed(8);
  if (destinationMarker) destinationMarker.setLatLng([selectedCoordinates.latitude, selectedCoordinates.longitude]);
  else {
    destinationMarker = L.marker([selectedCoordinates.latitude, selectedCoordinates.longitude], { draggable: true }).addTo(orderMap);
    destinationMarker.on('dragend', () => {
      const { lat, lng } = destinationMarker.getLatLng();
      chooseLocation(lat, lng, 'Titik pengiriman');
    });
  }
  destinationMarker.bindPopup(escapeHtml(selectedCoordinates.label));

  const distance = calculateDistanceKm(production.latitude, production.longitude, selectedCoordinates.latitude, selectedCoordinates.longitude);
  const delivery = deliveryFor(distance);
  document.getElementById('delivery-label').textContent = delivery.zone;
  document.getElementById('delivery-fee').textContent = formatter.format(delivery.fee);
  document.getElementById('delivery-distance').textContent = `Jarak garis lurus ${distance.toFixed(2)} km dari rumah produksi`;
  updateSummary();
}

function initializeMap() {
  orderMap = L.map('order-map').setView([production.latitude, production.longitude], 12);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap contributors'
  }).addTo(orderMap);
  productionLayer = L.layerGroup().addTo(orderMap);
  renderProductionLocation();
  orderMap.on('click', (event) => chooseLocation(event.latlng.lat, event.latlng.lng, 'Titik pengiriman'));
}

function renderProductionLocation() {
  if (!productionLayer) return;
  productionLayer.clearLayers();
  L.marker([production.latitude, production.longitude])
    .addTo(productionLayer)
    .bindPopup('<strong>Rumah Produksi Mipi Vlorist</strong>');
  [
    { radius: 3000, color: '#74a982' },
    { radius: 7000, color: '#d5bd57' },
    { radius: 10000, color: '#ca7378' }
  ].forEach(({ radius, color }) => L.circle([production.latitude, production.longitude], {
    radius, color, weight: 1, fillOpacity: 0.035
  }).addTo(productionLayer));
}

function renderProducts() {
  const select = document.getElementById('produk_id');
  if (!products.length) {
    products = FALLBACK_PRODUCTS;
  }
  select.innerHTML = '<option value="">Pilih produk</option>' + products.map((product) =>
    `<option value="${Number(product.produk_id)}">${escapeHtml(product.nama_produk)} — ${formatter.format(product.harga)}</option>`
  ).join('');
  document.querySelectorAll('#product-filters [data-flower-type]').forEach((button) => {
    const type = button.dataset.flowerType;
    const count = type === 'all' ? products.length : products.filter((product) => getFlowerType(product) === type).length;
    button.textContent = `${button.dataset.filterLabel} (${count})`;
  });
  renderProductCards();
}

function renderProductCards() {
  const grid = document.getElementById('product-grid');
  const visibleProducts = products.filter((product) =>
    currentFlowerFilter === 'all' || getFlowerType(product) === currentFlowerFilter
  );
  if (!visibleProducts.length) {
    grid.innerHTML = '<div class="empty-card">Belum ada produk untuk jenis bunga ini.</div>';
    return;
  }
  grid.innerHTML = visibleProducts.map((product) => {
    const type = getFlowerType(product);
    const typeClass = type === 'Bunga Artificial' ? 'flower-artificial' : type === 'Fresh Flower' ? 'flower-fresh' : 'flower-chenille';
    const imageUrl = product.gambar_url || product.foto_url || '/images/bouquet-fallback.svg';
    return `
    <article class="product-card">
      <div class="product-art ${typeClass}">
        <img class="product-image" src="${escapeHtml(imageUrl)}" alt="Foto ${escapeHtml(product.nama_produk)}" loading="lazy" onerror="this.onerror=null;this.src='/images/bouquet-fallback.svg'">
        <span class="product-type-label">${escapeHtml(type)}</span>
      </div>
      <div class="product-card-content">
        <p class="product-category">${escapeHtml(product.kategori || 'Rangkaian pilihan')}</p>
        <h3 class="product-name">${escapeHtml(product.nama_produk)}</h3>
        <p class="product-description">${escapeHtml(product.deskripsi || 'Dirangkai dengan tangan, bisa disesuaikan dengan pilihanmu.')}</p>
        <div class="product-bottom"><span class="product-price">${formatter.format(product.harga)}</span>
          <button class="product-order" type="button" data-product-id="${Number(product.produk_id)}">Pilih Buket Ini ↗</button>
        </div>
      </div>
    </article>`;
  }).join('');
}

function renderCampusPresets() {
  const select = document.getElementById('campus-preset');
  select.innerHTML = '<option value="">Pilih kampus (opsional)</option>' + campuses.map((campus, index) =>
    `<option value="${index}">${escapeHtml(campus.nama_kampus)}</option>`
  ).join('');
}

async function loadCatalogAndLocations() {
  try {
    const configResponse = await fetch(`${API_BASE}/store-config`);
    if (configResponse.ok) {
      const config = await configResponse.json();
      if (/^62\d{8,15}$/.test(config.whatsappNumber)) {
        WHATSAPP_NUMBER = config.whatsappNumber;
      }
    }
  } catch (error) {
    console.warn('Konfigurasi nomor WhatsApp toko tidak tersedia; memakai nomor bawaan.', error);
  }

  try {
    const productResponse = await fetch(`${API_BASE}/produk`);
    if (!productResponse.ok) throw new Error(`API katalog merespons ${productResponse.status}.`);
    const productData = await productResponse.json();
    if (!Array.isArray(productData) || !productData.length) throw new Error('API katalog belum memiliki data produk.');
    products = productData;
  } catch (error) {
    products = FALLBACK_PRODUCTS;
    console.warn('Katalog memakai data cadangan karena API produk tidak tersedia.', error);
  }
  renderProducts();

  try {
    const locationResponse = await fetch(`${API_BASE}/public-locations`);
    if (!locationResponse.ok) throw new Error(`API geospasial merespons ${locationResponse.status}.`);
    const locationData = await locationResponse.json();
    const source = (locationData.produksi || [])[0];
    if (source) {
      production = { latitude: Number(source.latitude), longitude: Number(source.longitude) };
      renderProductionLocation();
      if (orderMap) orderMap.setView([production.latitude, production.longitude], 12);
    }
    campuses = locationData.kampus_wisuda || [];
  } catch (error) {
    campuses = [];
    console.warn('Data lokasi tidak tersedia; katalog tetap dapat digunakan.', error);
  }
  renderCampusPresets();
}

document.addEventListener('DOMContentLoaded', async () => {
  document.getElementById('year').textContent = new Date().getFullYear();
  try {
    initializeMap();
  } catch (error) {
    showFeedback('Peta lokasi sedang tidak tersedia. Katalog tetap dapat dilihat.', false);
    console.warn('Peta pemesanan tidak dapat diinisialisasi.', error);
  }
  document.getElementById('produk_id').addEventListener('change', updateSummary);
  document.getElementById('jumlah').addEventListener('input', updateSummary);
  document.getElementById('buktiPembayaran').addEventListener('change', updatePaymentPreview);
  document.getElementById('copy-payment-number').addEventListener('click', async () => {
    const selectedMethod = document.querySelector('[name="metode_pembayaran"]:checked');
    const feedback = document.getElementById('copy-payment-feedback');
    try {
      await navigator.clipboard.writeText(selectedMethod.dataset.paymentNumber);
      feedback.textContent = 'Tersalin!';
      feedback.classList.add('is-visible');
      setTimeout(() => feedback.classList.remove('is-visible'), 1800);
    } catch (error) {
      feedback.textContent = 'Tidak dapat menyalin. Silakan salin nomor secara manual.';
      feedback.classList.add('is-visible');
      console.warn('Nomor pembayaran gagal disalin ke clipboard.', error);
    }
  });
  document.getElementById('product-filters').addEventListener('click', (event) => {
    const button = event.target.closest('[data-flower-type]');
    if (!button) return;
    currentFlowerFilter = button.dataset.flowerType;
    document.querySelectorAll('[data-flower-type]').forEach((filterButton) => {
      const active = filterButton === button;
      filterButton.classList.toggle('is-active', active);
      filterButton.setAttribute('aria-pressed', String(active));
    });
    renderProductCards();
  });
  document.getElementById('product-grid').addEventListener('click', (event) => {
    const button = event.target.closest('[data-product-id]');
    if (!button) return;
    document.getElementById('produk_id').value = button.dataset.productId;
    updateSummary();
    document.getElementById('pesan').scrollIntoView({ behavior: 'smooth' });
  });
  document.getElementById('use-campus').addEventListener('click', () => {
    const selectedCampus = document.getElementById('campus-preset').value;
    if (selectedCampus === '') {
      showFeedback('Pilih kampus terlebih dahulu untuk memakai preset lokasi.', false);
      return;
    }
    const campus = campuses[Number(selectedCampus)];
    if (!campus) {
      showFeedback('Lokasi kampus tidak ditemukan. Muat ulang data lalu coba lagi.', false);
      return;
    }
    chooseLocation(campus.latitude, campus.longitude, campus.nama_kampus);
    orderMap.setView([campus.latitude, campus.longitude], 14);
  });
  document.getElementById('order-form').addEventListener('submit', submitOrder);

  renderProducts();
  renderCampusPresets();
  await loadCatalogAndLocations();
  updateSummary();
  if (orderMap) setTimeout(() => orderMap.invalidateSize(), 100);
});

async function submitOrder(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const button = document.getElementById('submit-order');
  if (!selectedCoordinates) {
    showFeedback('Tentukan titik pengiriman pada peta atau pilih preset kampus.', false);
    return;
  }
  if (!form.reportValidity()) return;

  const formData = new FormData(form);
  const customerName = formData.get('nama_pelanggan');
  const selectedProductId = Number(formData.get('produk_id'));
  const quantity = Number(formData.get('jumlah'));
  const paymentMethod = formData.get('metode_pembayaran');
  formData.set('produk_id', String(selectedProductId));
  formData.set('jumlah', String(quantity));
  formData.set('latitude', String(selectedCoordinates.latitude));
  formData.set('longitude', String(selectedCoordinates.longitude));
  formData.set('catatan_custom', [
    formData.get('warna_bunga') && `Warna bunga: ${formData.get('warna_bunga')}`,
    formData.get('warna_wrap') && `Warna wrap: ${formData.get('warna_wrap')}`,
    formData.get('tambahan_aksesori') && `Tambahan: ${formData.get('tambahan_aksesori')}`,
    formData.get('ucapan_kartu') && `Kartu ucapan: ${formData.get('ucapan_kartu')}`,
    formData.get('catatan_custom') && `Catatan lain: ${formData.get('catatan_custom')}`
  ].filter(Boolean).join('; '));
  button.disabled = true;
  button.textContent = 'Menyimpan pesanan…';
  showFeedback('', false);

  try {
    const response = await fetch(`${API_BASE}/orders`, {
      method: 'POST',
      body: formData
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Pesanan gagal disimpan.');

    const product = products.find((item) => item.produk_id === selectedProductId);
    const message = [
      'Halo Mipi Vlorist, saya ingin konfirmasi pesanan:',
      `Kode pelanggan: ${result.kode_pelanggan}`,
      `Nama: ${customerName}`,
      `Produk: ${product ? product.nama_produk : 'Buket pilihan'} (${quantity}x)`,
      `Keperluan: ${formData.get('keperluan')}`,
      `Metode pembayaran: ${paymentMethod}`,
      'Bukti transfer: Terlampir di Sistem',
      `Custom: ${formData.get('catatan_custom') || '-'}`,
      `Alamat: ${formData.get('alamat_pengiriman') || selectedCoordinates.label}`,
      `Jarak: ${result.jarak_km} km · ${result.zona_pengiriman}`,
      `Ongkir: ${formatter.format(result.ongkir)}`,
      `Total: ${formatter.format(result.total_harga)}`
    ].join('\n');
    showFeedback('Pesanan berhasil disimpan. WhatsApp akan dibuka untuk konfirmasi.', true);
    window.location.assign(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`);
  } catch (error) {
    showFeedback(error.message, false);
  } finally {
    button.disabled = false;
    button.innerHTML = 'Kirim Pesanan & Konfirmasi WA <span>↗</span>';
  }
}
