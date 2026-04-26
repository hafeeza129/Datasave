// DataVault — Shared App Logic

// ── Local storage helpers ─────────────────────────────
const DB = {
  get: (key) => JSON.parse(localStorage.getItem('dv_' + key) || 'null'),
  set: (key, val) => localStorage.setItem('dv_' + key, JSON.stringify(val)),
};

// ── Dark Mode ─────────────────────────────────────────
function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem('dv_theme', theme);
  const knob = document.getElementById('theme-knob');
  if (knob) knob.textContent = theme === 'dark' ? '🌙' : '☀️';
}

function toggleTheme() {
  const current = localStorage.getItem('dv_theme') || 'light';
  applyTheme(current === 'dark' ? 'light' : 'dark');
}

(function() {
  const saved = localStorage.getItem('dv_theme') || 'light';
  document.documentElement.setAttribute('data-theme', saved);
})();

// ── Profile Avatar initials ───────────────────────────
function getInitials(name) {
  if (!name) return '?';
  return name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
}

function renderProfileAvatars() {
  const session = DB.get('session');
  if (!session) return;
  document.querySelectorAll('.profile-avatar').forEach(el => {
    el.textContent = getInitials(session.name);
  });
}

// ── Session helpers ───────────────────────────────────
function getSession() { return DB.get('session'); }
function logout() {
  DB.set('session', null);
  localStorage.removeItem('dv_session');
  const isSubPage = window.location.pathname.includes('/pages/');
  window.location.href = isSubPage ? '../login.html' : 'login.html';
}

function getRootPath() {
  return window.location.pathname.includes('/pages/') ? '../' : '';
}

// ── Default weekly data ───────────────────────────────
const DEFAULT_WEEK = [
  { day: 'Mon', used: 1.2, limit: 2 },
  { day: 'Tue', used: 1.8, limit: 2 },
  { day: 'Wed', used: 0.9, limit: 2 },
  { day: 'Thu', used: 1.5, limit: 2 },
  { day: 'Fri', used: 1.2, limit: 2 },
  { day: 'Sat', used: 0.6, limit: 2 },
  { day: 'Sun', used: 0,   limit: 2 },
];

function getWeekData() { return DB.get('week') || DEFAULT_WEEK; }
function saveWeekData(data) { DB.set('week', data); }

// ── App usage data (per user) ─────────────────────────
const DEFAULT_APP_USAGE = [
  { app: 'YouTube',   icon: '▶', color: '#D85A30', bgColor: '#FAECE7', mb: 420 },
  { app: 'Instagram', icon: '◉', color: '#534AB7', bgColor: '#EEEDFE', mb: 280 },
  { app: 'WhatsApp',  icon: '◎', color: '#1D9E75', bgColor: '#E1F5EE', mb: 95  },
  { app: 'Chrome',    icon: '◐', color: '#BA7517', bgColor: '#FFF3DC', mb: 180 },
  { app: 'Spotify',   icon: '♪', color: '#1D9E75', bgColor: '#E1F5EE', mb: 65  },
  { app: 'Maps',      icon: '◈', color: '#534AB7', bgColor: '#EEEDFE', mb: 40  },
  { app: 'Other',     icon: '⊡', color: '#A09D98', bgColor: '#F0EDE8', mb: 120 },
];

function getTodayKey() { return new Date().toISOString().slice(0, 10); }

function getTodayAppUsage() {
  const session = getSession();
  if (!session) return DEFAULT_APP_USAGE;
  return DB.get('apps_' + session.email + '_' + getTodayKey()) || DEFAULT_APP_USAGE;
}

function saveTodayAppUsage(data) {
  const session = getSession();
  if (!session) return;
  DB.set('apps_' + session.email + '_' + getTodayKey(), data);
}

function getTotalUsedMB() {
  return getTodayAppUsage().reduce((s, a) => s + a.mb, 0);
}

function getTotalUsedGB() {
  return +(getTotalUsedMB() / 1024).toFixed(2);
}

// ── History (per user) ────────────────────────────────
function getHistory() {
  const session = getSession();
  if (!session) return [];
  return DB.get('history_' + session.email) || [];
}

function saveHistory(data) {
  const session = getSession();
  if (!session) return;
  DB.set('history_' + session.email, data);
}

function logTodayToHistory(note) {
  const used = getTotalUsedGB();
  const session = getSession();
  if (!session) return;
  const settings = DB.get('settings') || {};
  const limit = settings.limit || 2;
  const today = getTodayKey();
  const history = getHistory();
  const existing = history.findIndex(h => h.date && h.date.startsWith(today));
  const entry = {
    date: new Date().toISOString(),
    limit,
    used,
    saved: Math.max(0, +(limit - used).toFixed(2)),
    note: note || '',
    apps: getTodayAppUsage()
  };
  if (existing >= 0) history[existing] = entry;
  else history.unshift(entry);
  saveHistory(history);
}

// ── Color helper ──────────────────────────────────────
function usageColor(used, limit) {
  const pct = used / limit;
  if (pct > 0.85) return '#D85A30';
  if (pct > 0.60) return '#EF9F27';
  return '#1D9E75';
}

// ── DOMContentLoaded ──────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  const savedTheme = localStorage.getItem('dv_theme') || 'light';
  applyTheme(savedTheme);

  const path = window.location.pathname.split('/').pop();
  document.querySelectorAll('.nav-item').forEach(el => {
    el.classList.remove('active');
    const href = el.getAttribute('href').split('/').pop();
    if (href === path || (path === '' && href === 'index.html')) {
      el.classList.add('active');
    }
  });

  renderProfileAvatars();

  const planBadge = document.querySelector('.plan-badge');
  if (planBadge) {
    const settings = DB.get('settings') || {};
    planBadge.textContent = 'Plan: ' + (settings.limit || 2) + ' GB/day';
  }
});
