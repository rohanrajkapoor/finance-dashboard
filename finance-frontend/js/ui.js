// js/ui.js
// ---------------------------------------------------------------------------
// Shared UI helpers used across all pages.
// ---------------------------------------------------------------------------

// ─── Toast notifications ─────────────────────────────────────────────────────
const Toast = {
  container: null,

  init() {
    if (!this.container) {
      this.container = document.createElement('div');
      this.container.className = 'toast-container';
      document.body.appendChild(this.container);
    }
  },

  show(message, type = 'info', duration = 3500) {
    this.init();
    const icons = {
      success: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20,6 9,17 4,12"/></svg>`,
      error:   `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>`,
      info:    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`,
    };

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
      <span class="toast-icon">${icons[type] || icons.info}</span>
      <span>${message}</span>
    `;
    this.container.appendChild(toast);

    // Trigger enter animation
    requestAnimationFrame(() => {
      requestAnimationFrame(() => toast.classList.add('show'));
    });

    // Auto-remove
    setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => toast.remove(), 300);
    }, duration);
  },

  success: (msg) => Toast.show(msg, 'success'),
  error:   (msg) => Toast.show(msg, 'error'),
  info:    (msg) => Toast.show(msg, 'info'),
};

// ─── Modal helpers ────────────────────────────────────────────────────────────
const Modal = {
  open(id) {
    const el = document.getElementById(id);
    if (el) el.classList.add('open');
  },
  close(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove('open');
  },
  closeAll() {
    document.querySelectorAll('.modal-backdrop').forEach(m => m.classList.remove('open'));
  },
};

// Close modals when backdrop is clicked
document.addEventListener('click', (e) => {
  if (e.target.classList.contains('modal-backdrop')) Modal.closeAll();
});

// ─── Sidebar (mobile toggle) ──────────────────────────────────────────────────
function initSidebar() {
  const hamburger = document.getElementById('hamburger');
  const sidebar   = document.getElementById('sidebar');
  const overlay   = document.getElementById('sidebarOverlay');

  if (!hamburger) return;

  hamburger.addEventListener('click', () => {
    sidebar.classList.toggle('open');
    overlay.classList.toggle('open');
  });
  overlay.addEventListener('click', () => {
    sidebar.classList.remove('open');
    overlay.classList.remove('open');
  });
}

// ─── Live clock ───────────────────────────────────────────────────────────────
function initClock() {
  const el = document.getElementById('liveClock');
  if (!el) return;

  const tick = () => {
    const now = new Date();
    el.textContent = now.toLocaleTimeString('en-US', {
      hour: '2-digit', minute: '2-digit', second: '2-digit',
    });
  };
  tick();
  setInterval(tick, 1000);
}

// ─── Populate sidebar user info ───────────────────────────────────────────────
function initUserUI() {
  const user = Auth.getUser();
  if (!user) return;

  const nameEl   = document.getElementById('userName');
  const roleEl   = document.getElementById('userRole');
  const avatarEl = document.getElementById('userAvatar');

  if (nameEl)   nameEl.textContent   = user.name || 'User';
  if (roleEl)   roleEl.textContent   = user.role || 'viewer';
  if (avatarEl) avatarEl.textContent = (user.name || 'U').charAt(0).toUpperCase();

  // Hide admin-only nav items for non-admins
  if (user.role !== 'admin') {
    document.querySelectorAll('[data-role="admin"]').forEach(el => el.remove());
  }
  if (user.role === 'viewer') {
    document.querySelectorAll('[data-role="analyst"]').forEach(el => el.remove());
  }
}

// ─── Logout button ────────────────────────────────────────────────────────────
function initLogout() {
  const btn = document.getElementById('logoutBtn');
  if (btn) btn.addEventListener('click', Auth.logout);
}

// ─── Number counter animation ────────────────────────────────────────────────
function animateNumber(el, target, prefix = '', decimals = 2, duration = 1000) {
  const start     = 0;
  const startTime = performance.now();

  const step = (timestamp) => {
    const elapsed  = timestamp - startTime;
    const progress = Math.min(elapsed / duration, 1);
    // Ease out cubic
    const eased    = 1 - Math.pow(1 - progress, 3);
    const current  = start + (target - start) * eased;

    el.textContent = prefix + current.toLocaleString('en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });

    if (progress < 1) requestAnimationFrame(step);
  };

  requestAnimationFrame(step);
}

// ─── Format currency ─────────────────────────────────────────────────────────
function formatCurrency(amount, showSign = false) {
  const formatted = Math.abs(amount).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const sign = showSign && amount < 0 ? '−' : '';
  return sign + '₹' + formatted;
}

// ─── Format date ─────────────────────────────────────────────────────────────
function formatDate(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric',
  });
}

// ─── Error display in forms ──────────────────────────────────────────────────
function showFormErrors(errors = [], formId = '') {
  // Clear previous errors
  document.querySelectorAll(`${formId ? '#' + formId + ' ' : ''}.form-error`).forEach(e => e.remove());
  document.querySelectorAll(`${formId ? '#' + formId + ' ' : ''}.form-control.error`).forEach(e => e.classList.remove('error'));

  errors.forEach(({ field, message }) => {
    const input = document.querySelector(`[name="${field}"]`);
    if (input) {
      input.classList.add('error');
      const err = document.createElement('p');
      err.className = 'form-error';
      err.style.cssText = 'font-size:0.72rem;color:var(--expense);margin-top:4px;font-family:var(--font-mono)';
      err.textContent = message;
      input.parentNode.insertBefore(err, input.nextSibling);
    }
  });
}

// ─── Init all common page elements ───────────────────────────────────────────
function initPage() {
  requireAuth();
  initSidebar();
  initClock();
  initUserUI();
  initLogout();
}
