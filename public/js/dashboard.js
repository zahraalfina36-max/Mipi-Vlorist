const API_BASE = '/api';
const MAP_CENTER = [-2.118, 106.105];
const STATUS_OPTIONS = ['Pre-Order', 'Diproses', 'Siap Kirim', 'Selesai'];
const CURRENCY = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 });
const map = L.map('dashboard-map').setView(MAP_CENTER, 12);
const layerGroups = {
  production: L.layerGroup().addTo(map),
  orders: L.layerGroup().addTo(map),
  campuses: L.layerGroup().addTo(map),
  competitors: L.layerGroup().addTo(map)
};
const layerEnabled = { production: true, orders: true, campuses: true, competitors: true };

let geospatialData = null;
let filteredOrders = [];
let regionChart = null;
let purposeChart = null;
let regionChartData = [];
let purposeChartData = [];

L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  maxZoom: 19,
  attribution: '&copy; OpenStreetMap contributors'
}).addTo(map);

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[character]));
}

function popupContent(title, lines) {
  return `<div class="map-popup"><strong>${escapeHtml(title)}</strong>${lines.map((line) => `<br><small>${escapeHtml(line)}</small>`).join('')}</div>`;
}

function setFeedback(elementId, message, success) {
  const element = document.getElementById(elementId);
  element.textContent = message;
  element.classList.toggle('success', Boolean(success));
}

function makeDotIcon(color, symbol) {
  return L.divIcon({
    className: '',
    html: `<span style="display:grid;place-items:center;width:30px;height:30px;border:2px solid #fff;border-radius:50%;background:${color};color:#fff;font-size:13px;font-weight:700;box-shadow:0 2px 8px #0003">${symbol}</span>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15]
  });
}

function haversineKm(lat1, lng1, lat2, lng2) {
  const toRadians = (degrees) => degrees * Math.PI / 180;
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2
    + Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function loadProductionLayer() {
  const group = layerGroups.production;
  group.clearLayers();
  const production = geospatialData.produksi[0];
  if (!production) return;
  const position = [Number(production.latitude), Number(production.longitude)];
  L.marker(position, { icon: makeDotIcon('#bc7182', '⌂') })
    .bindPopup(popupContent(production.nama_tempat, [production.alamat, 'Titik pusat pengiriman']))
    .addTo(group);
  [
    { radius: 3000, color: '#74a982', label: 'Zona dekat · 3 km' },
    { radius: 7000, color: '#d5bd57', label: 'Zona sedang · 7 km' },
    { radius: 10000, color: '#ca7378', label: 'Zona jauh · 10 km' }
  ].forEach(({ radius, color, label }) => L.circle(position, {
    radius, color, weight: 1.5, fillColor: color, fillOpacity: 0.055
  }).bindPopup(label).addTo(group));
}

function loadOrderLayer() {
  const group = layerGroups.orders;
  group.clearLayers();
  const colors = { 'Sekitar Kampus': '#769a7d', 'Area Kos': '#9884ae', 'Pusat Kota': '#ca8b69', Lainnya: '#668ca2' };
  filteredOrders.forEach((order) => {
    const color = colors[order.wilayah] || '#779d81';
    const position = [Number(order.latitude), Number(order.longitude)];
    if (!Number.isFinite(position[0]) || !Number.isFinite(position[1])) return;
    L.marker(position, { icon: makeDotIcon(color, '•') })
      .bindPopup(popupContent(order.nama_pelanggan, [
        `${order.kode_pelanggan || 'Pelanggan'} · ${order.wilayah}`,
        `${order.nama_produk || 'Produk'} · ${order.keperluan}`,
        `${Number(order.jarak_km || 0).toFixed(2)} km · ${order.zona_pengiriman || 'Zona belum dihitung'}`,
        `Status: ${order.status_pesanan}`
      ]))
      .addTo(group);
  });
}

function loadCampusLayer() {
  const group = layerGroups.campuses;
  group.clearLayers();
  (geospatialData.kampus_wisuda || []).forEach((campus) => {
    const position = [Number(campus.latitude), Number(campus.longitude)];
    L.marker(position, { icon: makeDotIcon('#9481ae', '◆') })
      .bindPopup(popupContent(campus.nama_kampus, [
        `Jadwal wisuda: ${campus.tanggal_wisuda || 'Belum diumumkan'}`,
        campus.keterangan_promo || 'Siapkan promosi menjelang periode wisuda.'
      ]))
      .addTo(group);
  });
}

function loadCompetitorLayer() {
  const group = layerGroups.competitors;
  group.clearLayers();
  (geospatialData.kompetitor || []).forEach((competitor) => {
    const position = [Number(competitor.latitude), Number(competitor.longitude)];
    L.marker(position, { icon: makeDotIcon('#ce9364', '✿') })
      .bindPopup(popupContent(competitor.nama_kompetitor, [
        competitor.jenis_usaha || 'Jenis usaha belum diisi',
        competitor.alamat || 'Alamat belum diisi'
      ]))
      .addTo(group);
  });
}

function applyLayerVisibility() {
  Object.entries(layerGroups).forEach(([name, group]) => {
    if (layerEnabled[name] && !map.hasLayer(group)) group.addTo(map);
    if (!layerEnabled[name] && map.hasLayer(group)) map.removeLayer(group);
  });
}

function renderCharts(stats) {
  regionChartData = stats.wilayah || [];
  purposeChartData = stats.keperluan || [];
  if (typeof Chart === 'undefined') return;
  if (regionChart) regionChart.destroy();
  if (purposeChart) purposeChart.destroy();
  regionChart = new Chart(document.getElementById('region-chart'), {
    type: 'bar',
    data: {
      labels: regionChartData.map((item) => item.label),
      datasets: [{ data: regionChartData.map((item) => Number(item.jumlah)), backgroundColor: ['#c78694', '#a8bdab', '#c5b4d2', '#e3c18e'], borderRadius: 5, maxBarThickness: 38 }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: { y: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: '#f1ece8' } }, x: { grid: { display: false } } }
    }
  });
  purposeChart = new Chart(document.getElementById('purpose-chart'), {
    type: 'doughnut',
    data: {
      labels: purposeChartData.map((item) => item.label),
      datasets: [{ data: purposeChartData.map((item) => Number(item.jumlah)), backgroundColor: ['#bc7182', '#d2ab75', '#9eb49f', '#aa9abc'], borderWidth: 3, borderColor: '#fff' }]
    },
    options: { responsive: true, maintainAspectRatio: false, cutout: '66%', plugins: { legend: { position: 'bottom', labels: { boxWidth: 9, padding: 12, font: { size: 9 } } } } }
  });
}

function renderRecommendations(stats) {
  const container = document.getElementById('recommendation-list');
  const campuses = [...(geospatialData.kampus_wisuda || [])].sort((a, b) => {
    if (!a.tanggal_wisuda) return 1;
    if (!b.tanggal_wisuda) return -1;
    return String(a.tanggal_wisuda).localeCompare(String(b.tanggal_wisuda));
  });
  const items = [];
  if (campuses[0]) {
    const date = campuses[0].tanggal_wisuda
      ? new Date(campuses[0].tanggal_wisuda).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
      : 'jadwal belum diumumkan';
    items.push({ title: campuses[0].nama_kampus, text: `Pantau jadwal ${date}; siapkan katalog dan pre-order wisuda lebih awal.` });
  }
  if (stats.wilayah_terbanyak) {
    items.push({ title: `Fokus ${stats.wilayah_terbanyak}`, text: `${(stats.wilayah || []).find((item) => item.label === stats.wilayah_terbanyak)?.jumlah || 0} pesanan tercatat. Uji promosi atau titik temu di area ini.` });
  }
  if (stats.keperluan_terbanyak) {
    items.push({ title: `Paket ${stats.keperluan_terbanyak}`, text: 'Tonjolkan kategori terlaris pada katalog, konten sosial, dan penawaran bundel.' });
  }
  container.innerHTML = items.map((item, index) => `
    <div class="recommendation-item"><span class="recommendation-number">0${index + 1}</span><div><strong>${escapeHtml(item.title)}</strong><p>${escapeHtml(item.text)}</p></div></div>
  `).join('') || '<p class="text-muted">Tambahkan pesanan dan titik kampus untuk memperoleh rekomendasi.</p>';
}

function renderZoneSummary(stats) {
  const container = document.getElementById('zone-summary');
  const zones = stats.zona_pengiriman || [];
  const max = Math.max(1, ...zones.map((zone) => Number(zone.jumlah)));
  container.innerHTML = zones.map((zone) => {
    const percent = Math.round(Number(zone.jumlah) / max * 100);
    return `<div class="zone-stat"><div class="zone-stat-top"><i class="zone-dot ${zone.label.startsWith('Area Dekat') ? 'zone-green' : zone.label.startsWith('Area Sedang') ? 'zone-yellow' : zone.label.startsWith('Area Jauh') ? 'zone-orange' : 'zone-red'}"></i>${escapeHtml(zone.label)}</div><strong>${Number(zone.jumlah)}</strong><small>pesanan</small><div class="zone-progress"><span style="width:${percent}%"></span></div></div>`;
  }).join('') || '<p class="text-muted">Belum ada data zona pengiriman.</p>';
}

function renderStats(stats) {
  document.getElementById('stat-orders').textContent = Number(stats.total_pesanan || 0).toLocaleString('id-ID');
  document.getElementById('stat-region').textContent = stats.wilayah_terbanyak || '—';
  document.getElementById('stat-purpose').textContent = stats.keperluan_terbanyak || '—';
  document.getElementById('stat-campus').textContent = (geospatialData.kampus_wisuda || []).length.toLocaleString('id-ID');
  renderCharts(stats);
  renderRecommendations(stats);
  renderZoneSummary(stats);
}

function renderOrderTable(orders) {
  const body = document.getElementById('orders-table-body');
  document.getElementById('table-count').textContent = `${orders.length} pesanan`;
  if (!orders.length) {
    body.innerHTML = '<tr><td colspan="9" class="table-empty">Tidak ada pesanan untuk filter ini.</td></tr>';
    return;
  }
  body.innerHTML = orders.map((order) => {
    const paymentStatus = order.status_pembayaran || 'Menunggu Verifikasi';
    const paymentClass = paymentStatus === 'Lunas / Terverifikasi' ? 'paid'
      : paymentStatus === 'Ditolak' ? 'rejected' : 'pending';
    return `
    <tr>
      <td><strong>${escapeHtml(order.nama_pelanggan)}</strong><small>${escapeHtml(order.kode_pelanggan || 'Tanpa kode')} · ${escapeHtml(order.nomor_wa || '—')}</small></td>
      <td><strong>${escapeHtml(order.nama_produk || 'Produk dihapus')}</strong><small>${Number(order.jumlah)} item</small></td>
      <td>${escapeHtml(order.wilayah)}<small>${escapeHtml(order.keperluan)}</small></td>
      <td>${Number(order.jarak_km || 0).toFixed(2)} km<small>${CURRENCY.format(order.ongkir || 0)} · ${escapeHtml(order.zona_pengiriman || '—')}</small></td>
      <td><strong>${CURRENCY.format(order.total_harga || 0)}</strong></td>
      <td><div class="payment-proof-cell">${order.bukti_pembayaran ? `<img src="${escapeHtml(order.bukti_pembayaran)}" alt="Bukti pembayaran ${escapeHtml(order.kode_pelanggan || '')}" loading="lazy">` : '<span class="payment-proof-empty">Tidak ada lampiran</span>'}<button class="payment-review-link" type="button" data-review-payment="${Number(order.pesanan_id)}">Lihat Bukti</button></div><small>${escapeHtml(order.metode_pembayaran || '—')}</small></td>
      <td><span class="payment-status-badge ${paymentClass}">${escapeHtml(paymentStatus)}</span><div class="payment-quick-actions"><button type="button" data-payment-decision="${Number(order.pesanan_id)}" data-payment-status="Lunas / Terverifikasi">Verifikasi Lunas</button><button type="button" data-payment-decision="${Number(order.pesanan_id)}" data-payment-status="Ditolak">Tolak</button></div></td>
      <td><select class="status-select" data-status-id="${Number(order.pesanan_id)}" aria-label="Status pesanan ${escapeHtml(order.kode_pelanggan || order.pesanan_id)}">${STATUS_OPTIONS.map((status) => `<option ${status === order.status_pesanan ? 'selected' : ''}>${status}</option>`).join('')}</select></td>
      <td><button class="delete-order" type="button" data-delete-id="${Number(order.pesanan_id)}">Hapus</button></td>
    </tr>`;
  }).join('');
}

function renderCompetitorTable(competitors) {
    const body = document.getElementById('competitor-table-body');
    document.getElementById('competitor-count').textContent = `${competitors.length} titik`;
    if (!competitors.length) {
      body.innerHTML = '<tr><td colspan="5" class="table-empty">Belum ada titik kompetitor.</td></tr>';
      return;
    }
    body.innerHTML = competitors.map((competitor) => `
      <tr data-competitor-row="${Number(competitor.kompetitor_id)}" data-lat="${Number(competitor.latitude)}" data-lng="${Number(competitor.longitude)}">
        <td><input class="form-control" data-field="nama_kompetitor" maxlength="100" value="${escapeHtml(competitor.nama_kompetitor)}" aria-label="Nama kompetitor"></td>
        <td><input class="form-control" data-field="jenis_usaha" maxlength="100" value="${escapeHtml(competitor.jenis_usaha || '')}" aria-label="Jenis usaha"></td>
        <td><input class="form-control" data-field="alamat" maxlength="255" value="${escapeHtml(competitor.alamat || '')}" aria-label="Alamat kompetitor"></td>
        <td>${Number(competitor.latitude).toFixed(5)}, ${Number(competitor.longitude).toFixed(5)}</td>
        <td><button class="delete-order" type="button" data-save-competitor="${Number(competitor.kompetitor_id)}">Simpan</button><button class="delete-order ml-2" type="button" data-delete-competitor="${Number(competitor.kompetitor_id)}">Hapus</button></td>
      </tr>`).join('');
}

async function loadOrders() {
  const query = new URLSearchParams();
  const region = document.getElementById('filter-region').value;
  const purpose = document.getElementById('filter-purpose').value;
  const status = document.getElementById('filter-status').value;
  if (region) query.set('wilayah', region);
  if (purpose) query.set('keperluan', purpose);
  if (status) query.set('status', status);
  const response = await fetch(`${API_BASE}/pesanan?${query.toString()}`);
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Data pesanan gagal dimuat.');
  filteredOrders = result;
  renderOrderTable(result);
  loadOrderLayer();
  applyLayerVisibility();
}

async function loadDashboard() {
  const response = await fetch(`${API_BASE}/geospasial`);
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Data geospasial gagal dimuat.');
  geospatialData = result;
  loadProductionLayer();
  loadCampusLayer();
  loadCompetitorLayer();
  applyLayerVisibility();
  renderStats(result.statistik);
  renderCompetitorTable(result.kompetitor || []);
  await loadOrders();
}

document.querySelectorAll('[data-layer]').forEach((checkbox) => {
  checkbox.addEventListener('change', () => {
    layerEnabled[checkbox.dataset.layer] = checkbox.checked;
    applyLayerVisibility();
  });
});

['filter-region', 'filter-purpose', 'filter-status'].forEach((id) => {
  document.getElementById(id).addEventListener('change', () => {
    loadOrders().catch((error) => window.alert(error.message));
  });
});

document.getElementById('refresh-dashboard').addEventListener('click', () => {
  loadDashboard().catch((error) => window.alert(error.message));
});

document.getElementById('orders-table-body').addEventListener('change', async (event) => {
  const select = event.target.closest('[data-status-id]');
  if (!select) return;
  select.disabled = true;
  try {
    const response = await fetch(`${API_BASE}/pesanan/${select.dataset.statusId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status_pesanan: select.value })
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Status pesanan gagal diubah.');
    await loadDashboard();
  } catch (error) {
    window.alert(error.message);
    await loadDashboard();
  } finally {
    select.disabled = false;
  }
});

document.getElementById('orders-table-body').addEventListener('click', async (event) => {
  const button = event.target.closest('[data-delete-id]');
  if (!button || !window.confirm('Hapus pesanan ini? Tindakan ini tidak dapat dibatalkan.')) return;
  button.disabled = true;
  try {
    const response = await fetch(`${API_BASE}/pesanan/${button.dataset.deleteId}`, { method: 'DELETE' });
    if (!response.ok) {
      const result = await response.json();
      throw new Error(result.error || 'Pesanan gagal dihapus.');
    }
    await loadDashboard();
  } catch (error) {
    window.alert(error.message);
    button.disabled = false;
  }
});

window.addEventListener('payment-status-updated', () => {
  loadOrders().catch((error) => window.alert(error.message));
});

document.getElementById('competitor-table-body').addEventListener('click', async (event) => {
  const saveButton = event.target.closest('[data-save-competitor]');
  const deleteButton = event.target.closest('[data-delete-competitor]');
  if (!saveButton && !deleteButton) return;
  const row = event.target.closest('[data-competitor-row]');
  const id = (saveButton || deleteButton).dataset[saveButton ? 'saveCompetitor' : 'deleteCompetitor'];
  const button = saveButton || deleteButton;
  button.disabled = true;
  try {
    let response;
    if (saveButton) {
      const name = row.querySelector('[data-field="nama_kompetitor"]').value.trim();
      if (!name) throw new Error('Nama kompetitor wajib diisi.');
      response = await fetch(`${API_BASE}/kompetitor/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nama_kompetitor: name,
          jenis_usaha: row.querySelector('[data-field="jenis_usaha"]').value.trim(),
          alamat: row.querySelector('[data-field="alamat"]').value.trim(),
          latitude: Number(row.dataset.lat),
          longitude: Number(row.dataset.lng)
        })
      });
    } else {
      if (!window.confirm('Hapus titik kompetitor ini?')) {
        button.disabled = false;
        return;
      }
      response = await fetch(`${API_BASE}/kompetitor/${id}`, { method: 'DELETE' });
    }
    if (!response.ok) {
      const result = await response.json();
      throw new Error(result.error || 'Perubahan kompetitor gagal disimpan.');
    }
    await loadDashboard();
  } catch (error) {
    window.alert(error.message);
  } finally {
    button.disabled = false;
  }
});

document.getElementById('point-type').addEventListener('change', (event) => {
  const isCampus = event.target.value === 'campus';
  document.getElementById('competitor-fields').classList.toggle('hidden', isCampus);
  document.getElementById('campus-fields').classList.toggle('hidden', !isCampus);
  document.getElementById('point-business').required = !isCampus;
});

map.on('click', (event) => {
  const latitude = event.latlng.lat;
  const longitude = event.latlng.lng;
  document.getElementById('point-lat').value = latitude.toFixed(8);
  document.getElementById('point-lng').value = longitude.toFixed(8);
  document.getElementById('selected-coordinate').textContent = `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
});

document.getElementById('point-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  if (!form.reportValidity()) return;
  const latitude = document.getElementById('point-lat').value;
  const longitude = document.getElementById('point-lng').value;
  if (!latitude || !longitude) {
    setFeedback('point-feedback', 'Pilih koordinat dengan mengklik peta terlebih dahulu.', false);
    return;
  }
  const isCampus = document.getElementById('point-type').value === 'campus';
  const payload = isCampus ? {
    nama_kampus: document.getElementById('point-name').value.trim(),
    tanggal_wisuda: document.getElementById('point-date').value || null,
    keterangan_promo: document.getElementById('point-promo').value.trim(),
    latitude, longitude
  } : {
    nama_kompetitor: document.getElementById('point-name').value.trim(),
    jenis_usaha: document.getElementById('point-business').value.trim(),
    alamat: document.getElementById('point-address').value.trim(),
    latitude, longitude
  };
  const button = form.querySelector('button[type="submit"]');
  button.disabled = true;
  setFeedback('point-feedback', '', false);
  try {
    const response = await fetch(`${API_BASE}/${isCampus ? 'kampus' : 'kompetitor'}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Titik lokasi gagal disimpan.');
    form.reset();
    document.getElementById('point-lat').value = '';
    document.getElementById('point-lng').value = '';
    document.getElementById('selected-coordinate').textContent = 'Belum dipilih — klik peta';
    document.getElementById('point-business').required = true;
    document.getElementById('competitor-fields').classList.remove('hidden');
    document.getElementById('campus-fields').classList.add('hidden');
    setFeedback('point-feedback', 'Titik berhasil disimpan dan peta diperbarui.', true);
    await loadDashboard();
  } catch (error) {
    setFeedback('point-feedback', error.message, false);
  } finally {
    button.disabled = false;
  }
});

loadDashboard().catch((error) => {
  document.getElementById('orders-table-body').innerHTML = `<tr><td colspan="9" class="table-empty">${escapeHtml(error.message)} Pastikan database sudah diimpor.</td></tr>`;
  document.getElementById('recommendation-list').textContent = error.message;
});
setTimeout(() => map.invalidateSize(), 100);
