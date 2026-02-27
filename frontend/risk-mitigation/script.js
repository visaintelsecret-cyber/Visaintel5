/**
 * Risk Mitigation Checklist — Load case context, filters, search, live progress
 */

(function () {
  const token = localStorage.getItem('visaintel_access_token');
  if (!token) {
    window.location.href = '/login-access/';
    return;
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

  const params = new URLSearchParams(window.location.search);
  const caseId = params.get('id');

  const user = JSON.parse(localStorage.getItem('visaintel_user') || '{}');
  const displayName = user.name || (user.email ? user.email.split('@')[0].replace(/\./g, ' ').replace(/\b\w/g, c => c.toUpperCase()) : 'Sarah Jenkins');
  const initials = (user.name || user.email || 'SJ').split(/[\s@.]/).filter(Boolean).slice(0, 2).map(s => s[0].toUpperCase()).join('') || 'SJ';

  const userNameEl = document.getElementById('userName');
  const avatarEl = document.getElementById('avatar');
  if (userNameEl) userNameEl.textContent = displayName;
  if (avatarEl) avatarEl.textContent = initials;

  const subtitleEl = document.getElementById('mitigationSubtitle');

  if (caseId) {
    const caseRef = `Case #REF-${String(caseId).slice(0, 8).toUpperCase()}`;
    document.getElementById('breadcrumbId').textContent = caseRef;

    const btnBack = document.getElementById('btnBackToReport');
    if (btnBack) btnBack.href = `/report-case/?id=${caseId}`;

    subtitleEl.textContent = caseRef;

    const apiBase = window.VISAINTEL_API_URL || '';
    fetch(`${apiBase}/api/cases/${caseId}/full`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.intake) {
          const id = data.intake.identity || data.intake;
          const full = [id.givenNames, id.surnames].filter(Boolean).join(' ') ||
            [id.surnames, id.givenNames].filter(Boolean).join(' ') ||
            id.full_name || id.fullNameAlt || data.intake.applicantName || 'Applicant';
          document.getElementById('breadcrumbApplicant').textContent = full.toUpperCase();
          if (subtitleEl) subtitleEl.textContent = `${full} — ${caseRef}`;
        }
      })
      .catch(() => {});
  } else {
    document.getElementById('breadcrumbApplicant').textContent = '—';
    if (subtitleEl) subtitleEl.textContent = 'Select a case from the dashboard to view risk mitigation.';
  }

  // Toast helper
  function toast(msg, type = '') {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.className = 'toast show' + (type ? ' ' + type : '');
    clearTimeout(el._toastTimer);
    el._toastTimer = setTimeout(() => {
      el.classList.remove('show');
    }, 2500);
  }

  // Filter & search state
  let currentFilter = 'all';
  let searchQuery = '';

  const listEl = document.getElementById('riskFlagsList');
  const emptyEl = document.getElementById('riskFlagsEmpty');
  const items = Array.from(document.querySelectorAll('.risk-flag-item'));
  const totalItems = items.length;

  function getResolvedCount() {
    return items.filter((item) => item.querySelector('.risk-flag-checkbox')?.checked).length;
  }

  function getPendingCount() {
    return items.filter((item) => !item.classList.contains('resolved') && !item.querySelector('.risk-flag-checkbox')?.checked).length;
  }

  function getCriticalCount() {
    return items.filter((item) => item.dataset.severity === 'critical').length;
  }

  function matchesFilter(item) {
    const severity = item.dataset.severity || '';
    const status = item.dataset.status || '';
    const resolved = item.classList.contains('resolved') || item.querySelector('.risk-flag-checkbox')?.checked;

    if (currentFilter === 'critical' && severity !== 'critical') return false;
    if (currentFilter === 'moderate' && severity !== 'moderate') return false;
    if (currentFilter === 'resolved' && !resolved) return false;
    if (currentFilter === 'pending' && resolved) return false;

    if (searchQuery) {
      const text = (item.textContent || '').toLowerCase();
      if (!text.includes(searchQuery.toLowerCase())) return false;
    }

    return true;
  }

  function applyFilterAndSearch() {
    let visible = 0;
    items.forEach((item) => {
      const show = matchesFilter(item);
      item.classList.toggle('hidden', !show);
      if (show) visible++;
    });
    if (emptyEl) {
      emptyEl.hidden = visible > 0;
    }
  }

  function updateProgress() {
    const resolved = getResolvedCount();
    const pct = totalItems > 0 ? Math.round((resolved / totalItems) * 100) : 0;

    const progressEl = document.getElementById('mitigationProgress');
    const barEl = document.getElementById('progressBar');
    const totalFlagsEl = document.getElementById('totalFlags');
    const resolvedEl = document.getElementById('resolvedCount');
    const pendingEl = document.getElementById('pendingCount');

    if (progressEl) progressEl.textContent = pct + '%';
    if (barEl) barEl.style.width = pct + '%';
    if (totalFlagsEl) totalFlagsEl.textContent = String(totalItems);
    if (resolvedEl) resolvedEl.textContent = String(resolved);
    if (pendingEl) pendingEl.textContent = String(totalItems - resolved);

    // Est. time: fewer pending = less time
    const pending = totalItems - resolved;
    const estDays = pending <= 2 ? 2 : pending <= 4 ? 4.5 : 7;
    const estEl = document.getElementById('estTime');
    if (estEl) estEl.textContent = estDays + '.0 Days';
  }

  function updateQuickStats() {
    const resolvedEl = document.getElementById('resolvedCount');
    const pendingEl = document.getElementById('pendingCount');
    const criticalEl = document.getElementById('criticalCount');
    if (resolvedEl) resolvedEl.textContent = String(getResolvedCount());
    if (pendingEl) pendingEl.textContent = String(getPendingCount());
    if (criticalEl) criticalEl.textContent = String(getCriticalCount());
  }

  // Search
  document.getElementById('searchFlags')?.addEventListener('input', (e) => {
    searchQuery = (e.target.value || '').trim();
    applyFilterAndSearch();
  });

  // Filter dropdown
  const btnFilter = document.getElementById('btnFilter');
  const filterDropdown = document.getElementById('filterDropdown');

  btnFilter?.addEventListener('click', (e) => {
    e.stopPropagation();
    const isOpen = !filterDropdown?.hidden;
    if (filterDropdown) filterDropdown.hidden = isOpen;
    btnFilter?.setAttribute('aria-expanded', String(!isOpen));
  });

  document.addEventListener('click', () => {
    if (filterDropdown && !filterDropdown.hidden) {
      filterDropdown.hidden = true;
      btnFilter?.setAttribute('aria-expanded', 'false');
    }
  });

  filterDropdown?.addEventListener('click', (e) => {
    const opt = e.target.closest('.filter-opt');
    if (!opt) return;
    filterDropdown.querySelectorAll('.filter-opt').forEach((o) => o.classList.remove('active'));
    opt.classList.add('active');
    currentFilter = opt.dataset.filter || 'all';
    applyFilterAndSearch();
    filterDropdown.hidden = true;
    btnFilter?.setAttribute('aria-expanded', 'false');
  });

  // Checkbox changes → update progress
  items.forEach((item) => {
    const cb = item.querySelector('.risk-flag-checkbox');
    if (!cb) return;
    cb.addEventListener('change', () => {
      if (cb.checked) {
        item.classList.add('resolved');
        item.querySelector('.action-status')?.classList.remove('status-pending', 'status-review');
        item.querySelector('.action-status')?.classList.add('status-resolved');
        item.querySelector('.action-status').textContent = 'Resolved';
        item.dataset.status = 'resolved';
      }
      updateProgress();
      updateQuickStats();
      applyFilterAndSearch();
    });
  });

  // View Detailed Plan toggle
  document.querySelectorAll('.btn-link[data-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.toggle;
      const detail = document.getElementById('detail' + id);
      if (!detail) return;
      const isExpanded = detail.classList.toggle('expanded');
      btn.classList.toggle('expanded', isExpanded);
      const isHistory = detail.querySelector('h5')?.textContent?.includes('History');
      btn.textContent = isExpanded ? 'Hide details ▲' : (isHistory ? 'View History &gt;' : 'View Detailed Plan &gt;');
    });
  });

  // Save Progress
  document.querySelector('.btn-save')?.addEventListener('click', async () => {
    const state = items.map((item) => {
      const cb = item.querySelector('.risk-flag-checkbox');
      return { id: cb?.id, checked: cb?.checked };
    });
    if (caseId) {
      try {
        const res = await fetch(`${window.VISAINTEL_API_URL || ''}/api/cases/${caseId}/risk-mitigation-state`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ checklistState: state }),
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.success) {
          toast('Progress saved.', 'success');
          return;
        }
      } catch (_) {}
    }
    localStorage.setItem('risk_mitigation_state_' + (caseId || 'default'), JSON.stringify(state));
    toast('Progress saved locally.', 'success');
  });

  // Request Final AI Re-Score
  document.querySelector('.btn-rescore')?.addEventListener('click', async () => {
    if (!caseId) {
      toast('Select a case first.', 'error');
      return;
    }
    const btn = document.querySelector('.btn-rescore');
    if (btn) { btn.disabled = true; btn.textContent = 'Re-scoring…'; }
    try {
      const res = await fetch(`${window.VISAINTEL_API_URL || ''}/api/cases/${caseId}/score`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({}),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        toast('AI Re-Score complete. Refresh the report to see updated scores.');
      } else {
        throw new Error(data.message || data.error || 'Re-score failed');
      }
    } catch (err) {
      toast(err.message || 'Re-score failed.', 'error');
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = 'Request Final AI Re-Score'; }
    }
  });

  // Keyboard shortcut: Ctrl+S to save
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey && e.key === 's') {
      e.preventDefault();
      document.querySelector('.btn-save')?.click();
    }
  });

  // Restore saved state (from API or localStorage)
  function applyState(state) {
    if (!Array.isArray(state)) return;
    state.forEach(({ id, checked }) => {
      const cb = document.getElementById(id);
      if (cb) {
        cb.checked = !!checked;
        const item = cb.closest('.risk-flag-item');
        if (item && checked) {
          item.classList.add('resolved');
          const status = item.querySelector('.action-status');
          if (status) {
            status.classList.remove('status-pending', 'status-review');
            status.classList.add('status-resolved');
            status.textContent = 'Resolved';
          }
          item.dataset.status = 'resolved';
        }
      }
    });
  }
  (async function restoreState() {
    if (!caseId) return;
    try {
      const res = await fetch(`${window.VISAINTEL_API_URL || ''}/api/cases/${caseId}/risk-mitigation-state`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        if (data.checklistState?.length) {
          applyState(data.checklistState);
        }
      }
    } catch (_) {}
    const saved = localStorage.getItem('risk_mitigation_state_' + caseId);
    if (saved) {
      try {
        applyState(JSON.parse(saved));
      } catch (_) {}
    }
  })().finally(() => {
    updateProgress();
    updateQuickStats();
    applyFilterAndSearch();
  });
})();
