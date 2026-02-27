/**
 * Visa Refusal Global Trend — Filter, auth, live API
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

  const filterPassport = document.getElementById('filterPassport');
  const filterVisaType = document.getElementById('filterVisaType');
  const filterPeriod = document.getElementById('filterPeriod');
  const btnApply = document.getElementById('btnApply');
  const btnReset = document.getElementById('btnReset');
  const btnDownload = document.getElementById('btnDownload');

  const COUNTRY_CODE_TO_NAME = { IN: 'India', CN: 'China', NG: 'Nigeria', PK: 'Pakistan', BD: 'Bangladesh', GB: 'United Kingdom', DE: 'Germany', FR: 'France', JP: 'Japan', CA: 'Canada', BR: 'Brazil', MX: 'Mexico', PH: 'Philippines', VN: 'Vietnam', ET: 'Ethiopia' };

  function daysFromPeriod(p) {
    const m = { '7d': 7, '30d': 30, '90d': 90 };
    return m[p] || 30;
  }

  async function fetchRefusalTrends() {
    const params = new URLSearchParams();
    params.set('days', String(daysFromPeriod(filterPeriod?.value || '30d')));
    const passportVal = filterPassport?.value;
    if (passportVal) params.set('country', COUNTRY_CODE_TO_NAME[passportVal] || passportVal);
    if (filterVisaType?.value) params.set('visaType', filterVisaType.value);
    const res = await fetch(`${apiBase}/api/analytics/refusal-trends?${params}`, {
      headers: { Authorization: `Bearer ${token}` },
      credentials: 'include',
    });
    if (!res.ok) throw new Error('Failed to fetch refusal trends');
    return res.json();
  }

  function escapeHtml(s) {
    if (s == null || s === '') return '—';
    const div = document.createElement('div');
    div.textContent = String(s);
    return div.innerHTML;
  }

  function renderTrends(data) {
    const el = (id) => document.getElementById(id);
    if (el('kpiRefusalRate')) el('kpiRefusalRate').textContent = data.globalRefusalRate.toFixed(1) + '%';
    const changeEl = el('kpiRefusalChange');
    if (changeEl) {
      const change = data.refusalRateChange;
      changeEl.textContent = (change >= 0 ? '+' : '') + change.toFixed(1) + '%';
      changeEl.className = 'kpi-card-change ' + (change > 0 ? 'negative' : change < 0 ? 'positive' : '');
    }
    if (el('kpiRefusalBadge')) el('kpiRefusalBadge').textContent = `vs ${daysFromPeriod(filterPeriod?.value || '30d')}d baseline`;
    if (el('kpiScans')) el('kpiScans').textContent = data.totalOutcomes.toLocaleString();
    if (el('kpiVolatility')) {
      const vol = data.totalOutcomes > 0 ? data.refusalRateChange / 10 : 0;
      el('kpiVolatility').textContent = Math.abs(vol).toFixed(2);
    }
    if (el('kpiAlerts')) el('kpiAlerts').textContent = String(data.refusedCount).padStart(2, '0');

    // Bar fill
    const barFill = document.querySelector('.kpi-card-bar .kpi-bar-fill');
    if (barFill) barFill.style.width = Math.min(100, data.globalRefusalRate) + '%';

    // Trend table body — by country
    const trendBody = document.getElementById('trendBody');
    if (trendBody) {
      if (data.byCountry?.length) {
        trendBody.innerHTML = data.byCountry.slice(0, 10).map((r) => `
          <tr>
            <td><strong>${escapeHtml(r.country)}</strong></td>
            <td><div class="trend-bar"><span class="fill ${r.refusalRate > 50 ? 'high' : r.refusalRate > 25 ? 'medium' : 'low'}" style="width: ${Math.min(100, r.refusalRate)}%"></span></div></td>
            <td class="${r.refusalRate > 30 ? 'change-negative' : 'change-positive'}">${r.refusalRate.toFixed(1)}%</td>
            <td>${r.count}</td>
            <td><span class="status-badge ${r.refusalRate > 50 ? 'critical' : r.refusalRate > 25 ? 'watch' : 'stable'}">${r.refusalRate > 50 ? 'CRITICAL' : r.refusalRate > 25 ? 'WATCH' : 'STABLE'}</span></td>
          </tr>
        `).join('');
      } else {
        trendBody.innerHTML = '<tr><td colspan="5">No outcome data yet. Submit cases and log outcomes to see trends.</td></tr>';
      }
    }
  }

  async function applyFilters() {
    try {
      const data = await fetchRefusalTrends();
      renderTrends(data);
    } catch (err) {
      console.error('Refusal trends:', err);
    }
  }

  function resetFilters() {
    if (filterPassport) filterPassport.value = '';
    if (filterVisaType) filterVisaType.value = '';
    if (filterPeriod) filterPeriod.value = '30d';
    applyFilters();
  }

  btnApply?.addEventListener('click', applyFilters);
  btnReset?.addEventListener('click', resetFilters);

  btnDownload?.addEventListener('click', async (e) => {
    e.preventDefault();
    try {
      const data = await fetchRefusalTrends();
      const csv = [
        ['Country', 'Refusal Rate', 'Count'].join(','),
        ...(data.byCountry || []).map((r) => [r.country, r.refusalRate.toFixed(1), r.count].join(',')),
      ].join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `visaintel-refusal-trends-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(a.href);
    } catch (_) {
      alert('Export failed. Please try again.');
    }
  });

  // Initial load
  applyFilters();

  document.querySelector('.btn-expand-map')?.addEventListener('click', () => {
    window.location.href = '/consular-intelligence/';
  });
  document.querySelector('.btn-investigate')?.addEventListener('click', () => {
    alert('Investigate Cluster — drill into anomaly pattern.');
  });
  document.querySelector('.btn-dismiss')?.addEventListener('click', () => {
    alert('Intelligence dismissed.');
  });
})();
