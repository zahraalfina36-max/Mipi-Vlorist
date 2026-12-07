const PRODUCT_API = '/api/produk';
const PRICE_FORMAT = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 });

let products = [];

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[character]));
}

function setFeedback(message, success) {
  const feedback = document.getElementById('admin-feedback');
  feedback.textContent = message;
  feedback.classList.toggle('success', Boolean(success));
}

function typeClass(type) {
  if (type === 'Bunga Artificial') return 'artificial';
  if (type === 'Fresh Flower') return 'fresh';
  return 'chenille';
}

function updateImagePreview(imageUrl) {
  const preview = document.getElementById('product-image-preview');
  preview.src = imageUrl.trim() || '/images/bouquet-fallback.svg';
}

function renderMetrics() {
  document.getElementById('metric-total').textContent = products.length.toLocaleString('id-ID');
  document.getElementById('metric-artificial').textContent = products.filter((product) => product.jenis_bunga === 'Bunga Artificial').length.toLocaleString('id-ID');
  document.getElementById('metric-fresh').textContent = products.filter((product) => product.jenis_bunga === 'Fresh Flower').length.toLocaleString('id-ID');
  document.getElementById('metric-chenille').textContent = products.filter((product) => product.jenis_bunga === 'Kawat Bulu').length.toLocaleString('id-ID');
}

function renderProducts() {
  const body = document.getElementById('admin-product-rows');
  const search = document.getElementById('product-search').value.trim().toLocaleLowerCase('id-ID');
  const visibleProducts = products.filter((product) => [
    product.nama_produk,
    product.jenis_bunga,
    product.kategori
  ].some((value) => String(value || '').toLocaleLowerCase('id-ID').includes(search)));

  if (!visibleProducts.length) {
    body.innerHTML = `<tr><td colspan="5" class="admin-empty">${products.length ? 'Tidak ada produk yang cocok dengan pencarian.' : 'Belum ada produk di katalog.'}</td></tr>`;
    renderMetrics();
    return;
  }

  body.innerHTML = visibleProducts.map((product) => {
    const type = typeClass(product.jenis_bunga);
    const symbol = product.jenis_bunga === 'Fresh Flower' ? '❀' : product.jenis_bunga === 'Bunga Artificial' ? '✿' : '✽';
    const imageUrl = product.gambar_url || product.foto_url || '/images/bouquet-fallback.svg';
    return `
      <tr>
        <td><div class="admin-product-name"><img class="admin-product-photo" src="${escapeHtml(imageUrl)}" alt="" loading="lazy" onerror="this.onerror=null;this.src='/images/bouquet-fallback.svg'"><div><b title="${escapeHtml(product.nama_produk)}">${escapeHtml(product.nama_produk)}</b><small>${escapeHtml(product.deskripsi || 'Tanpa deskripsi')}</small></div></div></td>
        <td><span class="admin-type-pill pill-${type}">${escapeHtml(product.jenis_bunga || 'Kawat Bulu')}</span></td>
        <td>${escapeHtml(product.kategori || '—')}</td>
        <td class="admin-price">${PRICE_FORMAT.format(product.harga)}</td>
        <td><div class="admin-row-actions"><button class="admin-row-action" type="button" data-edit-product="${Number(product.produk_id)}">Edit</button><button class="admin-row-action danger" type="button" data-delete-product="${Number(product.produk_id)}">Hapus</button></div></td>
      </tr>`;
  }).join('');
  renderMetrics();
}

async function loadProducts() {
  const response = await fetch(PRODUCT_API);
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Katalog gagal dimuat.');
  products = result;
  renderProducts();
}

function resetForm() {
  const form = document.getElementById('product-form');
  form.reset();
  delete form.dataset.productId;
  updateImagePreview('');
  document.getElementById('editor-mode').textContent = 'PRODUK BARU';
  document.getElementById('editor-title').textContent = 'Tambah produk';
  document.getElementById('save-product').innerHTML = 'Simpan produk <span>↗</span>';
  document.getElementById('cancel-edit').classList.add('hidden');
}

function startEditing(productId) {
  const product = products.find((item) => item.produk_id === Number(productId));
  if (!product) {
    setFeedback('Produk tidak ditemukan. Muat ulang katalog lalu coba lagi.', false);
    return;
  }
  const form = document.getElementById('product-form');
  form.dataset.productId = String(product.produk_id);
  form.elements.namedItem('nama_produk').value = product.nama_produk;
  form.elements.namedItem('jenis_bunga').value = product.jenis_bunga || 'Kawat Bulu';
  form.elements.namedItem('kategori').value = product.kategori || '';
  form.elements.namedItem('harga').value = Number(product.harga);
  form.elements.namedItem('deskripsi').value = product.deskripsi || '';
  form.elements.namedItem('gambar_url').value = product.gambar_url || product.foto_url || '';
  form.elements.namedItem('foto_kredit').value = product.foto_kredit || '';
  updateImagePreview(form.elements.namedItem('gambar_url').value);
  document.getElementById('editor-mode').textContent = 'EDIT PRODUK';
  document.getElementById('editor-title').textContent = 'Perbarui produk';
  document.getElementById('save-product').innerHTML = 'Simpan perubahan <span>↗</span>';
  document.getElementById('cancel-edit').classList.remove('hidden');
  document.getElementById('product-editor').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

document.getElementById('product-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  if (!form.reportValidity()) return;

  const formData = new FormData(form);
  const payload = Object.fromEntries(formData.entries());
  payload.harga = Number(payload.harga);
  const productId = form.dataset.productId;
  const submitButton = document.getElementById('save-product');
  submitButton.disabled = true;
  setFeedback('', false);

  try {
    const response = await fetch(productId ? `${PRODUCT_API}/${productId}` : PRODUCT_API, {
      method: productId ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const result = response.status === 204 ? null : await response.json();
    if (!response.ok) throw new Error(result?.error || 'Produk gagal disimpan.');
    resetForm();
    await loadProducts();
    setFeedback(productId ? 'Perubahan produk berhasil disimpan.' : 'Produk baru berhasil ditambahkan ke katalog.', true);
  } catch (error) {
    setFeedback(error.message, false);
  } finally {
    submitButton.disabled = false;
  }
});

document.getElementById('admin-product-rows').addEventListener('click', async (event) => {
  const editButton = event.target.closest('[data-edit-product]');
  if (editButton) {
    startEditing(editButton.dataset.editProduct);
    return;
  }

  const deleteButton = event.target.closest('[data-delete-product]');
  if (!deleteButton) return;
  const product = products.find((item) => item.produk_id === Number(deleteButton.dataset.deleteProduct));
  if (!product || !window.confirm(`Hapus "${product.nama_produk}" dari katalog? Riwayat pesanan tetap disimpan.`)) return;

  deleteButton.disabled = true;
  try {
    const response = await fetch(`${PRODUCT_API}/${product.produk_id}`, { method: 'DELETE' });
    if (!response.ok) {
      const result = await response.json();
      throw new Error(result.error || 'Produk gagal dihapus.');
    }
    if (document.getElementById('product-form').dataset.productId === String(product.produk_id)) resetForm();
    await loadProducts();
    setFeedback('Produk berhasil dihapus dari katalog.', true);
  } catch (error) {
    setFeedback(error.message, false);
  } finally {
    deleteButton.disabled = false;
  }
});

document.getElementById('product-search').addEventListener('input', renderProducts);
document.getElementById('product-image-url').addEventListener('input', (event) => {
  updateImagePreview(event.currentTarget.value);
});
document.getElementById('cancel-edit').addEventListener('click', resetForm);
document.getElementById('new-product-shortcut').addEventListener('click', () => {
  resetForm();
  updateImagePreview('');
  document.getElementById('product-editor').scrollIntoView({ behavior: 'smooth', block: 'start' });
  document.getElementById('product-form').elements.namedItem('nama_produk').focus();
});

loadProducts().catch((error) => {
  document.getElementById('admin-product-rows').innerHTML = `<tr><td colspan="5" class="admin-empty">${escapeHtml(error.message)} Pastikan database sudah diperbarui.</td></tr>`;
});
