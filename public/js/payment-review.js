const PAYMENT_ORDERS_API = '/api/orders';
const PAYMENT_CURRENCY = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 });
const PAYMENT_STATUS_CLASS = {
  'Menunggu Verifikasi': 'pending',
  'Lunas / Terverifikasi': 'paid',
  Ditolak: 'rejected'
};

let paymentOrders = [];
let reviewOrderId = null;
let reviewTrigger = null;

function escapePaymentHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[character]));
}

function setPaymentFeedback(message, success) {
  const feedback = document.getElementById('admin-payment-feedback');
  if (!feedback) return;
  feedback.textContent = message;
  feedback.classList.toggle('success', Boolean(success));
}

function paymentBadge(status) {
  const label = status || 'Menunggu Verifikasi';
  return `<span class="payment-status-badge ${PAYMENT_STATUS_CLASS[label] || 'pending'}">${escapePaymentHtml(label)}</span>`;
}

function renderAdminPaymentOrders() {
  const body = document.querySelector('[data-payment-orders]');
  if (!body) return;
  if (!paymentOrders.length) {
    body.innerHTML = '<tr><td colspan="6" class="admin-empty">Belum ada pesanan pembayaran.</td></tr>';
    return;
  }
  body.innerHTML = paymentOrders.map((order) => `
    <tr>
      <td><b>${escapePaymentHtml(order.nama_pelanggan)}</b><small>${escapePaymentHtml(order.kode_pelanggan || 'Tanpa kode')}</small></td>
      <td>${escapePaymentHtml(order.nama_produk || 'Produk dihapus')}<small>${Number(order.jumlah)} item</small></td>
      <td><b>${PAYMENT_CURRENCY.format(order.total_harga || 0)}</b></td>
      <td><div class="payment-proof-cell">${order.bukti_pembayaran ? `<img src="${escapePaymentHtml(order.bukti_pembayaran)}" alt="Bukti pembayaran ${escapePaymentHtml(order.kode_pelanggan || '')}" loading="lazy">` : '<span class="payment-proof-empty">Tidak ada lampiran</span>'}<button class="payment-review-link" type="button" data-review-payment="${Number(order.pesanan_id)}">Lihat Bukti</button></div><small>${escapePaymentHtml(order.metode_pembayaran || '—')}</small></td>
      <td>${paymentBadge(order.status_pembayaran)}</td>
      <td><div class="payment-quick-actions"><button type="button" data-payment-decision="${Number(order.pesanan_id)}" data-payment-status="Lunas / Terverifikasi">Verifikasi Lunas</button><button type="button" data-payment-decision="${Number(order.pesanan_id)}" data-payment-status="Ditolak">Tolak</button></div></td>
    </tr>`).join('');
}

async function loadPaymentOrders() {
  const response = await fetch(PAYMENT_ORDERS_API);
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Pesanan pembayaran gagal dimuat.');
  paymentOrders = result;
  renderAdminPaymentOrders();
}

function renderPaymentReview(order) {
  const modal = document.getElementById('payment-review-modal');
  modal.querySelector('[data-payment-field="code"]').textContent = order.kode_pelanggan || '—';
  modal.querySelector('[data-payment-field="customer"]').textContent = order.nama_pelanggan || '—';
  modal.querySelector('[data-payment-field="product"]').textContent = `${order.nama_produk || 'Produk dihapus'} · ${Number(order.jumlah)} item`;
  modal.querySelector('[data-payment-field="total"]').textContent = PAYMENT_CURRENCY.format(order.total_harga || 0);
  modal.querySelector('[data-payment-field="method"]').textContent = order.metode_pembayaran || '—';
  const image = modal.querySelector('[data-payment-review-image]');
  const noImage = modal.querySelector('[data-payment-no-image]');
  image.hidden = !order.bukti_pembayaran;
  noImage.hidden = Boolean(order.bukti_pembayaran);
  if (order.bukti_pembayaran) image.src = order.bukti_pembayaran;
  else image.removeAttribute('src');
  modal.querySelectorAll('[data-review-status]').forEach((button) => {
    button.disabled = false;
    button.dataset.reviewId = String(order.pesanan_id);
  });
  modal.querySelector('[data-payment-review-feedback]').textContent = '';
}

async function openPaymentReview(orderId, trigger) {
  let order = paymentOrders.find((item) => Number(item.pesanan_id) === Number(orderId));
  if (!order) {
    await loadPaymentOrders();
    order = paymentOrders.find((item) => Number(item.pesanan_id) === Number(orderId));
  }
  if (!order) throw new Error('Pesanan tidak ditemukan. Perbarui daftar lalu coba lagi.');
  reviewOrderId = Number(order.pesanan_id);
  reviewTrigger = trigger;
  const modal = document.getElementById('payment-review-modal');
  renderPaymentReview(order);
  modal.hidden = false;
  modal.setAttribute('aria-hidden', 'false');
  modal.querySelector('.payment-review-close').focus();
}

function closePaymentReview() {
  const modal = document.getElementById('payment-review-modal');
  modal.hidden = true;
  modal.setAttribute('aria-hidden', 'true');
  reviewOrderId = null;
  if (reviewTrigger && reviewTrigger.isConnected) reviewTrigger.focus();
  reviewTrigger = null;
}

async function updatePaymentStatus(orderId, status, button) {
  if (!['Lunas / Terverifikasi', 'Ditolak'].includes(status)) return;
  if (button) button.disabled = true;
  const modalFeedback = document.querySelector('[data-payment-review-feedback]');
  if (modalFeedback) modalFeedback.textContent = 'Menyimpan keputusan…';
  try {
    const response = await fetch(`${PAYMENT_ORDERS_API}/${encodeURIComponent(orderId)}/verifikasi`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status_pembayaran: status })
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Status pembayaran gagal diperbarui.');
    await loadPaymentOrders();
    if (modalFeedback) modalFeedback.textContent = `Pembayaran diperbarui: ${status}.`;
    setPaymentFeedback(`Status pembayaran ${result.pesanan_id} diperbarui: ${status}.`, true);
    window.dispatchEvent(new Event('payment-status-updated'));
  } catch (error) {
    if (modalFeedback) modalFeedback.textContent = error.message;
    setPaymentFeedback(error.message, false);
  } finally {
    if (button && button.isConnected) button.disabled = false;
  }
}

document.addEventListener('click', async (event) => {
  const openButton = event.target.closest('[data-review-payment]');
  if (openButton) {
    try {
      await openPaymentReview(openButton.dataset.reviewPayment, openButton);
    } catch (error) {
      setPaymentFeedback(error.message, false);
      window.alert(error.message);
    }
    return;
  }

  if (event.target.closest('[data-close-payment-modal]')) {
    closePaymentReview();
    return;
  }

  const modalDecision = event.target.closest('[data-review-status]');
  const quickDecision = event.target.closest('[data-payment-decision]');
  const decision = modalDecision || quickDecision;
  if (decision) {
    const orderId = modalDecision ? decision.dataset.reviewId : decision.dataset.paymentDecision;
    await updatePaymentStatus(orderId || reviewOrderId, decision.dataset.reviewStatus || decision.dataset.paymentStatus, decision);
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !document.getElementById('payment-review-modal').hidden) closePaymentReview();
});

const refreshPaymentOrdersButton = document.getElementById('refresh-payment-orders');
if (refreshPaymentOrdersButton) {
  refreshPaymentOrdersButton.addEventListener('click', () => {
    refreshPaymentOrdersButton.disabled = true;
    loadPaymentOrders()
      .then(() => setPaymentFeedback('Daftar pesanan berhasil diperbarui.', true))
      .catch((error) => setPaymentFeedback(error.message, false))
      .finally(() => { refreshPaymentOrdersButton.disabled = false; });
  });
}

loadPaymentOrders().catch((error) => {
  const body = document.querySelector('[data-payment-orders]');
  if (body) body.innerHTML = `<tr><td colspan="6" class="admin-empty">${escapePaymentHtml(error.message)}</td></tr>`;
  setPaymentFeedback(error.message, false);
});
