/**
 * Institutional Gateway — Login form handler
 * Connects to backend /api/auth/login
 */

document.getElementById('loginForm').addEventListener('submit', async (e) => {
  e.preventDefault();

  const emailInput = document.getElementById('institutionalId');
  const passwordInput = document.getElementById('password');
  const submitBtn = e.target.querySelector('.submit-btn');

  const email = emailInput.value.trim();
  const password = passwordInput.value;

  if (!email || !password) {
    showError('Please enter your institutional ID and password.');
    return;
  }

  submitBtn.disabled = true;
  submitBtn.textContent = 'AUTHORIZING...';
  clearError();

  try {
    const apiBase = window.VISAINTEL_API_URL || '';
    const res = await fetch(`${apiBase}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      throw new Error(data.error || `Login failed (${res.status})`);
    }

    if (data.accessToken) {
      localStorage.setItem('visaintel_access_token', data.accessToken);
      if (data.refreshToken) {
        localStorage.setItem('visaintel_refresh_token', data.refreshToken);
      }
      if (data.user) {
        localStorage.setItem('visaintel_user', JSON.stringify(data.user));
      }
      window.location.href = '/dashboard-staff/';
    } else {
      throw new Error('Invalid response from server');
    }
  } catch (err) {
    showError(err.message || 'Authorization failed. Please try again.');
    submitBtn.disabled = false;
    submitBtn.innerHTML = '<span>AUTHORIZE & ENTER TERMINAL</span><span class="btn-arrow"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg></span>';
  }
});

function showError(message) {
  clearError();
  const form = document.getElementById('loginForm');
  const errorEl = document.createElement('div');
  errorEl.className = 'error-message';
  errorEl.textContent = message;
  form.insertBefore(errorEl, form.firstChild);
}

function clearError() {
  const existing = document.querySelector('.error-message');
  if (existing) existing.remove();
}
