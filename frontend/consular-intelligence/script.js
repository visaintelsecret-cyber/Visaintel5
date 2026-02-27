/**
 * Consular Strategic Intelligence — Auth guard, live API, map markers
 */

(function () {
  const token = localStorage.getItem('visaintel_access_token');
  if (!token) {
    window.location.href = '/login-access/';
    return;
  }

  const apiBase = window.VISAINTEL_API_URL || '';
  const logoutLink = document.getElementById('logoutLink');
  if (logoutLink) {
    logoutLink.addEventListener('click', (e) => {
      e.preventDefault();
      localStorage.removeItem('visaintel_access_token');
      localStorage.removeItem('visaintel_refresh_token');
      localStorage.removeItem('visaintel_user');
      window.location.href = '/login-access/';
    });
  }

  const user = JSON.parse(localStorage.getItem('visaintel_user') || '{}');
  const nameEl = document.querySelector('.user-name');
  const avatarEl = document.querySelector('.user-profile .avatar');
  if (user.email && nameEl) {
    const displayName = user.name || user.email.split('@')[0].replace(/\./g, ' ').replace(/\b\w/g, c => c.toUpperCase());
    nameEl.textContent = displayName;
  }
  if (avatarEl && (user.name || user.email)) {
    const initials = (user.name || user.email).split(/[\s@.]/).filter(Boolean).slice(0, 2).map(s => s[0]).join('').toUpperCase();
    avatarEl.textContent = initials || 'U';
  }

  // Equirectangular: viewBox 960x500
  function lngLatToXY(lng, lat) {
    const x = ((lng + 180) / 360) * 960;
    const y = ((90 - lat) / 180) * 500;
    return { x, y };
  }

  async function loadEmbassyMarkers() {
    const filterCountry = document.getElementById('filterCountry')?.value;
    const filterVisaType = document.getElementById('filterVisaType')?.value;
    const params = new URLSearchParams();
    if (filterCountry) params.set('country', filterCountry);
    if (filterVisaType) params.set('visaType', filterVisaType);
    try {
      const res = await fetch(`${apiBase}/api/analytics/embassy-stats?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
        credentials: 'include',
      });
      if (!res.ok) return;
      const stats = await res.json();
      const g = document.querySelector('.consular-intel .embassy-markers');
      if (!g) return;
      g.innerHTML = '';
      (stats || []).filter((s) => s.lat != null && s.lng != null).forEach((s) => {
        const { x, y } = lngLatToXY(s.lng, s.lat);
        const r = Math.min(14, Math.max(6, Math.sqrt(s.caseCount) * 2));
        const fill = s.refusalRate > 50 ? '#dc2626' : s.refusalRate > 25 ? '#eab308' : '#3b82f6';
        const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        circle.setAttribute('cx', String(x));
        circle.setAttribute('cy', String(y));
        circle.setAttribute('r', String(r));
        circle.setAttribute('fill', fill);
        circle.setAttribute('opacity', '0.85');
        circle.setAttribute('title', `${s.embassy}: ${s.refusalRate.toFixed(1)}% refusal, ${s.caseCount} cases`);
        g.appendChild(circle);
      });
    } catch (_) { /* ignore */ }
  }

  document.getElementById('filterCountry')?.addEventListener('change', loadEmbassyMarkers);
  document.getElementById('filterVisaType')?.addEventListener('change', loadEmbassyMarkers);
  document.querySelector('.btn-run')?.addEventListener('click', loadEmbassyMarkers);
  loadEmbassyMarkers();
  setInterval(loadEmbassyMarkers, 60000);

  // Live update timestamp
  const LIVE_UPDATE_INTERVAL_MS = 30000;
  function updateTimestamp() {
    const el = document.getElementById('lastUpdateTime');
    if (el) {
      const now = new Date();
      el.textContent = now.toISOString().slice(11, 16) + ' UTC';
    }
  }
  updateTimestamp();
  setInterval(updateTimestamp, LIVE_UPDATE_INTERVAL_MS);
})();
