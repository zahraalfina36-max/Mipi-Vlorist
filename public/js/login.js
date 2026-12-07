const LOGIN_STORAGE_KEY = 'mipi_vlorist_session';
const CUSTOMER_SESSION_TTL = 7 * 24 * 60 * 60 * 1000;

function saveLoginSession(session) {
  localStorage.setItem(LOGIN_STORAGE_KEY, JSON.stringify({
    ...session,
    expiresAt: session.expiresAt || Date.now() + CUSTOMER_SESSION_TTL
  }));
}

function setLoginFeedback(elementId, message, success) {
  const element = document.getElementById(elementId);
  element.textContent = message;
  element.classList.toggle('success', Boolean(success));
}

function enterAsCustomer(name, phone) {
  saveLoginSession({
    role: 'customer',
    nama: name.trim() || 'Pengunjung',
    nomor_wa: phone.trim()
  });
  window.location.assign('/index.html');
}

document.getElementById('login-year').textContent = new Date().getFullYear();

document.querySelectorAll('.login-tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    const adminSelected = tab.id === 'admin-tab';
    document.querySelectorAll('.login-tab').forEach((item) => {
      const active = item === tab;
      item.classList.toggle('is-active', active);
      item.setAttribute('aria-selected', String(active));
    });
    document.getElementById('admin-panel').hidden = !adminSelected;
    document.getElementById('customer-panel').hidden = adminSelected;
  });
});

document.getElementById('admin-login-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  if (!form.reportValidity()) return;
  const button = document.getElementById('admin-login-submit');
  button.disabled = true;
  setLoginFeedback('admin-login-feedback', '', false);
  try {
    const response = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({
        username: form.elements.namedItem('username').value,
        password: form.elements.namedItem('password').value
      })
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Login Admin gagal.');
    saveLoginSession({ role: 'admin', nama: 'Admin', expiresAt: Date.now() + 8 * 60 * 60 * 1000 });
    window.location.assign('/dashboard.html');
  } catch (error) {
    setLoginFeedback('admin-login-feedback', error.message || 'Tidak dapat menghubungi server. Pastikan aplikasi sedang berjalan.', false);
  } finally {
    button.disabled = false;
  }
});

document.getElementById('customer-login-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  if (!form.reportValidity()) return;
  enterAsCustomer(form.elements.namedItem('nama').value, form.elements.namedItem('nomor_wa').value);
});

document.getElementById('guest-login').addEventListener('click', () => enterAsCustomer('Pengunjung', ''));
