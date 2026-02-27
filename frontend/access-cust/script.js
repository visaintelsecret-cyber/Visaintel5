/**
 * Secure Access Terminal — Customer shortlink landing
 * Token from URL, validation, countdown, Initialize Session
 */

(function () {
  const apiBase = window.VISAINTEL_API_URL || 'http://localhost:3000';

  const tokenInput = document.getElementById('tokenInput');
  const tokenError = document.getElementById('tokenError');
  const btnInit = document.getElementById('btnInit');
  const toggleVis = document.querySelector('.toggle-visibility');
  const countHours = document.getElementById('countHours');
  const countMinutes = document.getElementById('countMinutes');
  const countSeconds = document.getElementById('countSeconds');
  const sessionIdEl = document.getElementById('sessionId');

  let expiresAt = null;
  let countdownInterval = null;

  // Parse token and expires from URL (?token=xxx&expires=ISO8601)
  function getParamsFromUrl() {
    const params = new URLSearchParams(window.location.search);
    const hash = window.location.hash ? new URLSearchParams(window.location.hash.slice(1)) : null;
    const token = params.get('token') || (hash && hash.get('token')) || '';
    const expires = params.get('expires') || (hash && hash.get('expires')) || '';
    return { token, expires };
  }

  // Generate session ID (SI-XXXX-XXX-XXXX)
  function generateSessionId() {
    const r = () => Math.random().toString(36).slice(2, 6).toUpperCase();
    return `SI-${Date.now().toString(36).slice(-4).toUpperCase()}-${r().slice(0, 3)}-${String(Math.floor(Math.random() * 10000)).padStart(4, '0')}`;
  }

  // Validate token via API (try applicant token first, then access link)
  async function validateToken(token) {
    const t = String(token || '').trim();
    if (!t) return { valid: false, error: 'Token required' };
    const tryApplicant = async () => {
      const res = await fetch(`${apiBase}/api/auth/applicant/validate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: t }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.valid && data.caseId) {
        return { valid: true, caseId: data.caseId, expiresAt: data.expiresAt || null };
      }
      return null;
    };
    const tryAccessLink = async () => {
      const res = await fetch(`${apiBase}/api/access-links/validate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: t }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.valid) {
        return { valid: true, expiresAt: data.expiresAt, linkId: data.linkId };
      }
      return null;
    };
    const result = await tryApplicant();
    if (result) return result;
    const linkResult = await tryAccessLink();
    if (linkResult) return linkResult;
    return { valid: false, error: 'Invalid or expired token' };
  }

  // Update countdown display
  function updateCountdown() {
    if (!expiresAt) {
      countHours.textContent = '00';
      countMinutes.textContent = '00';
      countSeconds.textContent = '00';
      return;
    }
    const diff = new Date(expiresAt) - new Date();
    if (diff <= 0) {
      countHours.textContent = '00';
      countMinutes.textContent = '00';
      countSeconds.textContent = '00';
      if (countdownInterval) {
        clearInterval(countdownInterval);
        countdownInterval = null;
      }
      btnInit.disabled = true;
      showError('Link has expired.');
      return;
    }
    const h = Math.floor(diff / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    const s = Math.floor((diff % 60000) / 1000);
    countHours.textContent = String(h).padStart(2, '0');
    countMinutes.textContent = String(m).padStart(2, '0');
    countSeconds.textContent = String(s).padStart(2, '0');
  }

  function showError(msg) {
    tokenError.textContent = msg;
    tokenError.hidden = false;
    tokenInput.classList.add('error');
  }

  function clearError() {
    tokenError.textContent = '';
    tokenError.hidden = true;
    tokenInput.classList.remove('error');
  }

  // Visibility toggle
  if (toggleVis && tokenInput) {
    toggleVis.addEventListener('click', () => {
      const isPass = tokenInput.type === 'password';
      tokenInput.type = isPass ? 'text' : 'password';
      toggleVis.classList.toggle('visible', isPass);
      toggleVis.setAttribute('aria-label', isPass ? 'Hide token' : 'Show token');
    });
  }

  // Initialize Session
  if (btnInit) {
    btnInit.addEventListener('click', async () => {
      const token = tokenInput?.value?.trim();
      if (!token) {
        showError('Please enter your access token.');
        return;
      }
      clearError();
      btnInit.disabled = true;
      try {
        const result = await validateToken(token);
        if (!result.valid) {
          showError(result.error || 'Invalid token');
          btnInit.disabled = false;
          return;
        }
        // Store token for assessment page
        sessionStorage.setItem('visaintel_access_link_token', token);
        sessionStorage.setItem('visaintel_access_link_expires', result.expiresAt || '');
        sessionStorage.setItem('visaintel_access_link_id', result.linkId || '');
        // Redirect to customer assessment
        window.location.href = '/assessment-cust/';
      } catch (err) {
        showError('Connection error. Please try again.');
        btnInit.disabled = false;
      }
    });
  }

  // Start countdown immediately
  function startCountdown(expiry) {
    expiresAt = expiry;
    updateCountdown();
    if (countdownInterval) clearInterval(countdownInterval);
    countdownInterval = setInterval(updateCountdown, 1000);
  }

  // On load: pre-fill from URL, start countdown immediately when token+expires present
  (async function init() {
    const { token: urlToken, expires: urlExpires } = getParamsFromUrl();

    if (urlToken && tokenInput) {
      tokenInput.value = urlToken;
      tokenInput.type = 'password';
      clearError();

      // If expires in URL: start countdown immediately (session opens right away)
      let parsedExpires = null;
      if (urlExpires) {
        try {
          const exp = decodeURIComponent(urlExpires);
          const d = new Date(exp);
          if (!isNaN(d.getTime())) parsedExpires = d;
        } catch (_) {}
      }
      if (parsedExpires) {
        startCountdown(parsedExpires.toISOString());
      }

      // Validate in background (or get expires if not in URL)
      btnInit.disabled = true;
      try {
        const result = await validateToken(urlToken);
        if (result.valid) {
          if (!expiresAt && result.expiresAt) startCountdown(result.expiresAt);
          else if (result.expiresAt) expiresAt = result.expiresAt;
        } else {
          showError(result.error || 'Invalid token');
        }
      } catch (_) {
        if (!expiresAt) showError('Could not verify token.');
      }
      btnInit.disabled = false;
    } else {
      updateCountdown();
    }

    // Session ID
    if (sessionIdEl) {
      sessionIdEl.textContent = generateSessionId();
    }
  })();
})();
