const crypto = require('crypto');
const express = require('express');
const { clearAdminCookie, getAdminSession, setAdminCookie } = require('../middleware/auth');

const router = express.Router();
const loginAttempts = new Map();
const MAX_FAILED_ATTEMPTS = 8;
const ATTEMPT_WINDOW_MS = 15 * 60 * 1000;

function sameSecret(candidate, expected) {
  const candidateHash = crypto.createHash('sha256').update(candidate).digest();
  const expectedHash = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(candidateHash, expectedHash);
}

router.post('/login', (req, res) => {
  const username = typeof req.body?.username === 'string' ? req.body.username : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const key = req.ip;
  const now = Date.now();
  const attempt = loginAttempts.get(key);
  if (attempt && now - attempt.startedAt < ATTEMPT_WINDOW_MS && attempt.failures >= MAX_FAILED_ATTEMPTS) {
    return res.status(429).json({ error: 'Terlalu banyak percobaan login. Silakan coba lagi beberapa menit.' });
  }

  const expectedUsername = process.env.ADMIN_USERNAME || '';
  const expectedPassword = process.env.ADMIN_PASSWORD || '';
  const valid = expectedUsername && expectedPassword
    && sameSecret(username, expectedUsername)
    && sameSecret(password, expectedPassword);

  if (!valid) {
    const current = attempt && now - attempt.startedAt < ATTEMPT_WINDOW_MS
      ? attempt
      : { startedAt: now, failures: 0 };
    current.failures += 1;
    loginAttempts.set(key, current);
    return res.status(401).json({ error: 'Username atau password admin salah!' });
  }

  loginAttempts.delete(key);
  setAdminCookie(req, res);
  res.json({ role: 'admin' });
});

router.get('/session', (req, res) => {
  const session = getAdminSession(req);
  res.json(session ? { role: session.role, expiresAt: session.expiresAt } : { role: 'anonymous' });
});

router.post('/logout', (req, res) => {
  clearAdminCookie(req, res);
  res.status(204).end();
});

module.exports = router;
