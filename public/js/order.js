const API_BASE = '/api';
let production = { latitude: -2.118, longitude: 106.105 };
const WHATSAPP_NUMBER = '6281234567890'; // Ganti dengan nomor resmi Mipi Vlorist.
const formatter = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 });

const FALLBACK_PRODUCTS = [
  { produk_id: 1, nama_produk: 'Buket Wisuda Kawat Bulu', jenis_bunga: 'Kawat Bulu', kategori: 'Wisuda', harga: 85000, deskripsi: 'Buket chenille stem warna pilihan, cocok untuk hadiah wisuda.', gambar_url: 'https://images.unsplash.com/photo-1490750967868-88aa4486c946?auto=format&fit=crop&w=900&h=900&q=85' },
  { produk_id: 2, nama_produk: 'Buket Ulang Tahun Pastel', jenis_bunga: 'Kawat Bulu', kategori: 'Ulang Tahun', harga: 95000, deskripsi: 'Rangkaian warna pastel dengan kartu ucapan personal.', gambar_url: 'https://images.unsplash.com/photo-1520763185298-1b434c919102?auto=format&fit=crop&w=900&h=900&q=85' },
  { produk_id: 3, nama_produk: 'Buket Anniversary Rose Chenille', jenis_bunga: 'Kawat Bulu', kategori: 'Anniversary', harga: 125000, deskripsi: 'Buket mawar kawat bulu dengan wrapping premium.', gambar_url: 'https://images.unsplash.com/photo-1525310072745-f49212b5ac6d?auto=format&fit=crop&w=900&h=900&q=85' },
  { produk_id: 4, nama_produk: 'Mini Bouquet Hemat', jenis_bunga: 'Kawat Bulu', kategori: 'Mini Bouquet', harga: 25000, deskripsi: 'Buket mungil untuk hadiah sederhana dan manis.', gambar_url: 'https://images.unsplash.com/photo-1494337095615-b5f370aad75f?auto=format&fit=crop&w=900&h=900&q=85' },
  { produk_id: 5, nama_produk: 'Buket Satu Tangkai', jenis_bunga: 'Kawat Bulu', kategori: 'Mini Bouquet', harga: 35000, deskripsi: 'Satu bunga chenille stem pilihan dalam kemasan minimalis.', gambar_url: 'https://images.unsplash.com/photo-1518895949257-7621c3c786d7?auto=format&fit=crop&w=900&h=900&q=85' },
  { produk_id: 6, nama_produk: 'Buket Custom + Boneka & Kartu Ucapan', jenis_bunga: 'Kawat Bulu', kategori: 'Custom', harga: 150000, deskripsi: 'Buket sesuai warna dan ukuran pilihan, termasuk boneka dan kartu ucapan.', gambar_url: 'https://images.unsplash.com/photo-1526045478516-99145907023c?auto=format&fit=crop&w=900&h=900&q=85' },
  { produk_id: 7, nama_produk: 'Buket Artificial Pastel', jenis_bunga: 'Bunga Artificial', kategori: 'Ulang Tahun', harga: 75000, deskripsi: 'Buket bunga artificial warna pastel yang tahan lama dan mudah dirawat.', gambar_url: 'https://images.unsplash.com/photo-1487530811176-3780de880c2d?auto=format&fit=crop&w=900&h=900&q=85' },
  { produk_id: 8, nama_produk: 'Buket Wisuda Artificial Premium', jenis_bunga: 'Bunga Artificial', kategori: 'Wisuda', harga: 125000, deskripsi: 'Rangkaian bunga artificial premium dengan wrapping pilihan.', gambar_url: 'https://images.unsplash.com/photo-1523438885200-e635ba2c371e?auto=format&fit=crop&w=900&h=900&q=85' },
  { produk_id: 9, nama_produk: 'Fresh Flower Bouquet Pastel', jenis_bunga: 'Fresh Flower', kategori: 'Ulang Tahun', harga: 135000, deskripsi: 'Rangkaian bunga segar bernuansa pastel; jenis bunga mengikuti ketersediaan harian.', gambar_url: 'https://images.unsplash.com/photo-1494972308805-463bc619d34e?auto=format&fit=crop&w=900&h=900&q=85' },
  { produk_id: 10, nama_produk: 'Fresh Rose Bouquet', jenis_bunga: 'Fresh Flower', kategori: 'Anniversary', harga: 150000, deskripsi: 'Buket mawar segar pilihan dengan kartu ucapan personal.', gambar_url: 'https://images.unsplash.com/photo-1519378058457-4c29a0a2efac?auto=format&fit=crop&w=900&h=900&q=85' },
  { produk_id: 11, nama_produk: 'Artificial Daisy Garden', jenis_bunga: 'Bunga Artificial', kategori: 'Mini Bouquet', harga: 65000, deskripsi: 'Rangkaian daisy artificial ceria dalam wrapping warna pilihan.', gambar_url: 'https://images.unsplash.com/photo-1468327768560-75b778cbb551?auto=format&fit=crop&w=900&h=900&q=85' },
  { produk_id: 12, nama_produk: 'Buket Mawar Artificial Premium', jenis_bunga: 'Bunga Artificial', kategori: 'Anniversary', harga: 120000, deskripsi: 'Buket mawar artificial premium yang tahan lama untuk hadiah spesial.', gambar_url: 'https://images.unsplash.com/photo-1457089328109-e5d9bd499191?auto=format&fit=crop&w=900&h=900&q=85' },
  { produk_id: 13, nama_produk: 'Fresh Daisy & Baby Breath', jenis_bunga: 'Fresh Flower', kategori: 'Hadiah Lainnya', harga: 115000, deskripsi: 'Daisy dan baby breath segar; komposisi mengikuti stok bunga harian.', gambar_url: 'https://images.unsplash.com/photo-1563241527-3004b7be0ffd?auto=format&fit=crop&w=900&h=900&q=85' },
  { produk_id: 14, nama_produk: 'Fresh Sunflower Bouquet', jenis_bunga: 'Fresh Flower', kategori: 'Ulang Tahun', harga: 130000, deskripsi: 'Buket bunga matahari segar bernuansa cerah dengan wrapping pilihan.', gambar_url: 'https://images.unsplash.com/photo-1531058020387-3be344556be6?auto=format&fit=crop&w=900&h=900&q=85' }
];

let products = FALLBACK_PRODUCTS;
let campuses = [];
let currentFlowerFilter = 'all';
let selectedCoordinates = null;
let destinationMarker = null;
let orderMap;
let productionLayer;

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
    const locationResponse = await fetch(`${API_BASE}/geospasial`);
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
  const payload = Object.fromEntries(formData.entries());
  payload.produk_id = Number(payload.produk_id);
  payload.jumlah = Number(payload.jumlah);
  payload.latitude = selectedCoordinates.latitude;
  payload.longitude = selectedCoordinates.longitude;
  payload.catatan_custom = [
    payload.warna_bunga && `Warna bunga: ${payload.warna_bunga}`,
    payload.warna_wrap && `Warna wrap: ${payload.warna_wrap}`,
    payload.tambahan_aksesori && `Tambahan: ${payload.tambahan_aksesori}`,
    payload.ucapan_kartu && `Kartu ucapan: ${payload.ucapan_kartu}`,
    payload.catatan_custom && `Catatan lain: ${payload.catatan_custom}`
  ].filter(Boolean).join('; ');
  button.disabled = true;
  button.textContent = 'Menyimpan pesanan…';
  showFeedback('', false);

  try {
    const response = await fetch(`${API_BASE}/pesanan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Pesanan gagal disimpan.');

    const product = selectedProduct();
    const message = [
      'Halo Mipi Vlorist, saya ingin konfirmasi pesanan:',
      `Kode pelanggan: ${result.kode_pelanggan}`,
      `Nama: ${payload.nama_pelanggan}`,
      `Produk: ${product ? product.nama_produk : 'Buket pilihan'} (${payload.jumlah}x)`,
      `Keperluan: ${payload.keperluan}`,
      `Custom: ${payload.catatan_custom || '-'}`,
      `Alamat: ${payload.alamat_pengiriman || selectedCoordinates.label}`,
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
    button.innerHTML = 'Simpan & lanjut ke WhatsApp <span>↗</span>';
  }
}
