const AUTH_STORAGE_KEY = 'mipi_vlorist_session';

function readAuthSession() {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const session = JSON.parse(raw);
    if (!session || !['admin', 'customer'].includes(session.role) || Number(session.expiresAt) <= Date.now()) {
      localStorage.removeItem(AUTH_STORAGE_KEY);
      return null;
    }
    return session;
  } catch (error) {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    return null;
  }
}

function redirectToLogin() {
  localStorage.removeItem(AUTH_STORAGE_KEY);
  window.location.replace('/login.html');
}

async function validateAdminSession() {
  try {
    const response = await fetch('/api/session', { cache: 'no-store', credentials: 'same-origin' });
    if (!response.ok) return false;
    const session = await response.json();
    return session.role === 'admin' && Number(session.expiresAt) > Date.now();
  } catch (error) {
    return false;
  }
}

async function initializePageAccess() {
  const session = readAuthSession();
  const page = window.location.pathname.toLowerCase();
  const adminPage = page === '/admin.html' || page === '/dashboard.html';
  if (!session) {
    redirectToLogin();
    return;
  }

  if (adminPage && session.role !== 'admin') {
    sessionStorage.setItem('mipi_access_notice', 'Halaman tersebut khusus Admin. Silakan masuk dengan akun Admin.');
    window.location.replace('/index.html');
    return;
  }

  if (session.role === 'admin' && !await validateAdminSession()) {
    redirectToLogin();
    return;
  }

  if (page === '/index.html') {
    document.querySelectorAll('[data-admin-only]').forEach((element) => {
      element.hidden = session.role !== 'admin';
    });
    const greeting = document.getElementById('login-greeting');
    if (greeting) greeting.textContent = session.nama ? `Hai, ${session.nama}` : 'Admin';
    const nameInput = document.querySelector('[name="nama_pelanggan"]');
    const phoneInput = document.querySelector('[name="nomor_wa"]');
    if (nameInput && !nameInput.value && session.nama && session.role === 'customer') nameInput.value = session.nama;
    if (phoneInput && !phoneInput.value && session.nomor_wa) phoneInput.value = session.nomor_wa;
    const notice = sessionStorage.getItem('mipi_access_notice');
    if (notice) {
      const noticeElement = document.getElementById('auth-notice');
      noticeElement.textContent = notice;
      noticeElement.hidden = false;
      sessionStorage.removeItem('mipi_access_notice');
    }
  }

  const logoutButton = document.getElementById('logout-button');
  if (logoutButton) {
    logoutButton.addEventListener('click', async () => {
      logoutButton.disabled = true;
      try {
        await fetch('/api/logout', { method: 'POST', credentials: 'same-origin' });
      } finally {
        localStorage.removeItem(AUTH_STORAGE_KEY);
        window.location.replace('/login.html');
      }
    });
  }

  document.documentElement.classList.remove('auth-pending');
}

initializePageAccess();
