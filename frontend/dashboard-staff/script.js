/**
 * Staff Command Center — Auth guard & user display
 */

(function () {
  const token = localStorage.getItem('visaintel_access_token');
  if (!token) {
    window.location.href = '/login-access/';
    return;
  }

  const user = JSON.parse(localStorage.getItem('visaintel_user') || '{}');
  const nameEl = document.querySelector('.user-name');

  // Admin setup banner
  const setupBanner = document.getElementById('adminSetupBanner');
  if (setupBanner && user.role === 'admin') {
    if (!sessionStorage.getItem('visaintel_admin_banner_dismissed')) {
      setupBanner.hidden = false;
    }
    document.getElementById('adminSetupDismiss')?.addEventListener('click', () => {
      setupBanner.hidden = true;
      sessionStorage.setItem('visaintel_admin_banner_dismissed', '1');
    });
  }
  const roleEl = document.querySelector('.user-role');
  const avatarEl = document.querySelector('.avatar');

  if (user.email && nameEl) {
    const displayName = user.name || user.email.split('@')[0].replace(/\./g, ' ').replace(/\b\w/g, c => c.toUpperCase());
    nameEl.textContent = displayName;
  }
  if (user.role && roleEl) {
    const roleLabel = user.role === 'admin' ? 'Senior Intelligence Analyst' : user.role;
    roleEl.textContent = roleLabel;
  }
  if (avatarEl && user.email) {
    const initials = (user.name || user.email)
      .split(/[\s@.]/)
      .filter(Boolean)
      .slice(0, 2)
      .map(s => s[0])
      .join('')
      .toUpperCase();
    avatarEl.textContent = initials || 'U';
  }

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

  // Sync nav active state and scroll to hash on load
  // Skip scroll for #global so header + Live Updates bar stay fully visible
  function syncNavFromHash() {
    const rawHash = window.location.hash || '';
    const section = rawHash.replace(/^#/, '') || 'global';
    const tab = document.querySelector(`.nav-tab[href="#${section}"]`);
    const target = document.getElementById(section);
    document.querySelectorAll('.nav-tab').forEach((t) => t.classList.remove('active'));
    if (tab) tab.classList.add('active');
    if (target && rawHash && section !== 'global') {
      requestAnimationFrame(() => {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  }
  if (window.location.hash) syncNavFromHash();
  window.addEventListener('hashchange', syncNavFromHash);

  // Ensure dashboard starts at top so header + Live Updates bar show fully (not half way)
  if (window.location.pathname.includes('/dashboard-staff') && (!window.location.hash || window.location.hash === '#global')) {
    window.scrollTo(0, 0);
  }

  // Nav tabs: update active state on click
  document.querySelectorAll('.nav-tab').forEach((tab) => {
    tab.addEventListener('click', (e) => {
      const href = tab.getAttribute('href');
      const hashMatch = href && (href.startsWith('#') || href.includes('#'));
      const hash = hashMatch ? (href.includes('#') ? href.split('#')[1] : href.slice(1)) : null;
      if (hash) {
        const target = document.getElementById(hash);
        if (target && href.startsWith('#')) {
          e.preventDefault();
          document.querySelectorAll('.nav-tab').forEach((t) => t.classList.remove('active'));
          tab.classList.add('active');
          target.scrollIntoView({ behavior: 'smooth' });
        }
      }
    });
  });

  // Load Real-Time Application Queues
  const apiBase = window.VISAINTEL_API_URL || '';
  const queuesTbody = document.getElementById('queuesTableBody');
  let currentStatusFilter = '';

  async function loadApplicationQueues(statusFilter) {
    if (!queuesTbody) return;
    const params = new URLSearchParams({ withSummary: 'true' });
    if (statusFilter) params.set('status', statusFilter);
    try {
      const res = await fetch(`${apiBase}/api/cases?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
        credentials: 'include',
      });
      if (!res.ok) {
        const errText = await res.text();
        throw new Error(res.status === 401 ? 'Session expired. Please log in again.' : errText || 'Failed to load cases');
      }
      const { cases } = await res.json();

      queuesTbody.innerHTML = '';
      if (!cases || cases.length === 0) {
        queuesTbody.innerHTML = '<tr class="queues-empty"><td colspan="6">No applications submitted yet.</td></tr>';
        return;
      }

      cases.forEach((c) => {
        const refId = c.id ? `IRA-${String(c.id).slice(0, 8).toUpperCase()}-X` : '—';
        const applicant = c.applicantName || '—';
        const postLoc = c.embassyLocation || c.destinationCountry || '—';
        const visaType = c.visaType || '—';
        const status = (c.status || '—').replace(/_/g, ' ');
        const dotClass = c.status === 'intake_pending' ? 'yellow' : 'green';
        const reportUrl = `/report-case/?id=${c.id}`;
        const mitigationUrl = `/risk-mitigation/?id=${c.id}`;
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td style="font-family:monospace;color:#64748b">${refId}</td>
          <td>${escapeHtml(applicant)}</td>
          <td><span class="location-dot ${dotClass}"></span> ${escapeHtml(postLoc)}</td>
          <td><span class="visa-badge">${escapeHtml(visaType)}</span></td>
          <td style="color:#64748b;text-transform:capitalize">${escapeHtml(status)}</td>
          <td>
            <a href="${reportUrl}" class="report-btn" title="Show full report">Report</a>
            <a href="${mitigationUrl}" class="mitigation-btn" title="Risk mitigation">Mitigation</a>
          </td>
        `;
        queuesTbody.appendChild(tr);
      });
    } catch (err) {
      const msg = err.message || 'Failed to load applications.';
      const isAuth = /expired|401|log in/i.test(msg);
      queuesTbody.innerHTML = `<tr class="queues-error"><td colspan="6">${escapeHtml(msg)} ${isAuth ? '<a href="/login-access/">Log in</a>' : '<a href="#" onclick="location.reload(); return false;">Refresh</a>'}</td></tr>`;
    }
  }

  function escapeHtml(s) {
    const div = document.createElement('div');
    div.textContent = s;
    return div.innerHTML;
  }

  loadApplicationQueues(currentStatusFilter);

  // Dashboard KPIs, Task Queue, Recent Ingestions — live from API
  function timeAgo(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    const s = Math.floor((Date.now() - d) / 60000);
    if (s < 1) return 'just now';
    if (s < 60) return `${s}m ago`;
    const h = Math.floor(s / 60);
    if (h < 24) return `${h}h ago`;
    return `${Math.floor(h / 24)}d ago`;
  }
  async function loadDashboardKpis() {
    try {
      const res = await fetch(`${apiBase}/api/analytics/dashboard-kpis`, {
        headers: { Authorization: `Bearer ${token}` },
        credentials: 'include',
      });
      if (!res.ok) return;
      const k = await res.json();
      const fmt = (n) => (n >= 1000 ? (n / 1000).toFixed(1) + 'k' : String(n));
      const el = (id) => document.getElementById(id);
      if (el('kpiActiveApps')) el('kpiActiveApps').textContent = fmt(k.activeApplications ?? 0);
      if (el('kpiCriticalAlerts')) el('kpiCriticalAlerts').textContent = String(k.criticalAlerts ?? 0);
      if (el('kpiAlertsChange')) el('kpiAlertsChange').textContent = k.driftAlertCount > 0 ? `+${k.driftAlertCount}` : '—';
      if (el('kpiSuccessRate')) el('kpiSuccessRate').textContent = k.successRate != null ? k.successRate.toFixed(1) + '%' : '—';
      if (el('kpiCase24h')) el('kpiCase24h').textContent = String(k.caseCount24h ?? 0);
      if (el('kpiPending')) el('kpiPending').textContent = k.pendingCount > 0 ? `${k.pendingCount} pending` : '—';

      const taskList = document.getElementById('taskQueueList');
      const taskBadge = document.getElementById('taskQueueBadge');
      if (taskBadge) taskBadge.textContent = (k.recentAlerts?.length ?? 0) > 0 ? `${k.recentAlerts.length} New` : '0';
      if (taskList) {
        if (k.recentAlerts?.length) {
          taskList.innerHTML = k.recentAlerts.map((a) => `
            <li class="task-item">
              <span class="task-severity ${a.severity === 'high' ? 'critical' : 'strategic'}">${a.severity === 'high' ? 'Critical' : 'Strategic'}</span>
              <span class="task-title">${escapeHtml(a.description)}</span>
              <span class="task-meta">${timeAgo(a.created_at)}</span>
              <span class="task-arrow">→</span>
            </li>
          `).join('');
        } else {
          taskList.innerHTML = '<li class="task-item task-empty"><span class="task-meta">No alerts. Run drift analysis for updates.</span></li>';
        }
      }
    } catch (_) { /* ignore */ }
  }
  async function loadRecentIngestions() {
    const ul = document.getElementById('ingestionList');
    if (!ul) return;
    try {
      const res = await fetch(`${apiBase}/api/training-ingestions?limit=5`, {
        headers: { Authorization: `Bearer ${token}` },
        credentials: 'include',
      });
      if (res.status === 403) {
        ul.innerHTML = '<li class="ingestion-item ingestion-empty"><span class="ingestion-desc">Admin only. Add keys & train AI in API Config.</span></li>';
        return;
      }
      if (!res.ok) throw new Error();
      const data = await res.json();
      const ingestions = data.ingestions || [];
      if (ingestions.length === 0) {
        ul.innerHTML = '<li class="ingestion-item ingestion-empty"><span class="ingestion-desc">No ingestions yet. Add from AI Training.</span></li>';
      } else {
        ul.innerHTML = ingestions.map((ing) => {
          const id = (ing.internal_label || ing.id?.slice(0, 8) || 'ING').toUpperCase().replace(/\s/g, '-');
          const tags = [ing.country, ing.visa_type].filter(Boolean).join(' · ');
          return `
            <li class="ingestion-item">
              <span class="ingestion-icon">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
              </span>
              <div class="ingestion-content">
                <span class="ingestion-id">${escapeHtml(id)}</span>
                <span class="ingestion-desc">${escapeHtml(tags || ing.source_type || '—')}</span>
              </div>
              <span class="ingestion-confidence">${escapeHtml(ing.status || 'pending')}</span>
            </li>
          `;
        }).join('');
      }
    } catch (_) {
      ul.innerHTML = '<li class="ingestion-item ingestion-empty"><span class="ingestion-desc">Failed to load ingestions.</span></li>';
    }
  }
  loadDashboardKpis();
  loadRecentIngestions();
  setInterval(loadDashboardKpis, 60000);
  setInterval(loadRecentIngestions, 60000);

  // Dashboard heatmap — embassy markers from API (viewBox 800x400)
  function lngLatToXY(lng, lat, w, h) {
    const W = w || 800, H = h || 400;
    return { x: ((lng + 180) / 360) * W, y: ((90 - lat) / 180) * H };
  }
  async function loadHeatmapMarkers() {
    try {
      const res = await fetch(`${apiBase}/api/analytics/embassy-stats`, {
        headers: { Authorization: `Bearer ${token}` },
        credentials: 'include',
      });
      if (!res.ok) return;
      const stats = await res.json();
      const g = document.querySelector('.embassy-markers-dash');
      if (!g) return;
      g.innerHTML = '';
      (stats || []).filter((s) => s.lat != null && s.lng != null).forEach((s) => {
        const { x, y } = lngLatToXY(s.lng, s.lat, 800, 400);
        const r = Math.min(12, Math.max(5, Math.sqrt(s.caseCount) * 1.5));
        const fill = s.refusalRate > 50 ? '#dc2626' : s.refusalRate > 25 ? '#eab308' : '#3b82f6';
        const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        circle.setAttribute('cx', String(x));
        circle.setAttribute('cy', String(y));
        circle.setAttribute('r', String(r));
        circle.setAttribute('fill', fill);
        circle.setAttribute('opacity', '0.85');
        circle.setAttribute('title', `${s.embassy}: ${s.refusalRate.toFixed(1)}% refusal`);
        g.appendChild(circle);
      });
    } catch (_) { /* ignore */ }
  }
  loadHeatmapMarkers();
  setInterval(loadHeatmapMarkers, 60000);

  // Filter dropdown
  const btnFilter = document.getElementById('btnFilter');
  const filterDropdown = document.getElementById('filterDropdown');
  btnFilter?.addEventListener('click', (e) => {
    e.stopPropagation();
    if (filterDropdown) filterDropdown.hidden = !filterDropdown.hidden;
  });
  document.addEventListener('click', () => {
    if (filterDropdown && !filterDropdown.hidden) filterDropdown.hidden = true;
  });
  filterDropdown?.addEventListener('click', (e) => {
    const opt = e.target.closest('.filter-opt');
    if (!opt) return;
    filterDropdown.querySelectorAll('.filter-opt').forEach((o) => o.classList.remove('active'));
    opt.classList.add('active');
    currentStatusFilter = opt.dataset.filter || '';
    loadApplicationQueues(currentStatusFilter);
    filterDropdown.hidden = true;
  });

  // Export Dataset
  document.getElementById('btnExportDataset')?.addEventListener('click', async () => {
    try {
      const params = new URLSearchParams({ withSummary: 'true' });
      if (currentStatusFilter) params.set('status', currentStatusFilter);
      const res = await fetch(`${apiBase}/api/cases?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
        credentials: 'include',
      });
      if (!res.ok) throw new Error('Failed to export');
      const { cases } = await res.json();
      const headers = ['Reference ID', 'Applicant', 'Post Location', 'Visa Type', 'Status', 'Created'];
      const rows = (cases || []).map((c) => [
        c.id ? `IRA-${String(c.id).slice(0, 8).toUpperCase()}-X` : '—',
        c.applicantName || '—',
        c.embassyLocation || c.destinationCountry || '—',
        c.visaType || '—',
        (c.status || '—').replace(/_/g, ' '),
        c.created_at ? new Date(c.created_at).toISOString().slice(0, 10) : '—',
      ]);
      const csv = [headers.join(','), ...rows.map((r) => r.map((s) => `"${String(s).replace(/"/g, '""')}"`).join(','))].join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `visaintel-cases-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(a.href);
    } catch (_) {
      alert('Export failed. Please try again.');
    }
  });

  // Settings: scroll to compliance section
  document.querySelector('.sidebar-item.settings')?.addEventListener('click', (e) => {
    const target = document.querySelector('#compliance');
    if (target) {
      e.preventDefault();
      document.querySelectorAll('.nav-tab').forEach((t) => t.classList.remove('active'));
      document.querySelector('.nav-tab[href="#compliance"]')?.classList.add('active');
      target.scrollIntoView({ behavior: 'smooth' });
    }
  });

  // Sidebar: update active on hash links (exclude external links)
  document.querySelectorAll('.sidebar-nav .sidebar-item').forEach((item) => {
    item.addEventListener('click', function () {
      const href = this.getAttribute('href');
      if (href && href.startsWith('#')) {
        document.querySelectorAll('.sidebar-nav .sidebar-item').forEach((t) => t.classList.remove('active'));
        this.classList.add('active');
      }
    });
  });
})();
