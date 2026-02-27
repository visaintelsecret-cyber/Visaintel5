/**
 * Access Form Submissions — Search, filter, AI summary, AI alternatives
 */

(function () {
  const token = localStorage.getItem('visaintel_access_token');
  if (!token) {
    window.location.href = '/login-access/';
    return;
  }

  const apiBase = window.VISAINTEL_API_URL || '';
  let allCases = [];
  let selectedCaseId = null;

  const submissionsBody = document.getElementById('submissionsBody');
  const detailPanel = document.getElementById('detailPanel');
  const detailPlaceholder = document.getElementById('detailPlaceholder');
  const detailContent = document.getElementById('detailContent');
  const totalCount = document.getElementById('totalCount');
  const filteredCount = document.getElementById('filteredCount');

  const searchInput = document.getElementById('searchInput');
  const filterStatus = document.getElementById('filterStatus');
  const filterVisaType = document.getElementById('filterVisaType');
  const filterCountry = document.getElementById('filterCountry');
  const btnApply = document.getElementById('btnApply');
  const btnReset = document.getElementById('btnReset');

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

  function escapeHtml(s) {
    if (s == null || s === '') return '—';
    const div = document.createElement('div');
    div.textContent = String(s);
    return div.innerHTML;
  }

  function statusBadge(status) {
    const c = (status || '').replace(/-/g, '_');
    return `<span class="status-badge ${c}">${escapeHtml(status || '—')}</span>`;
  }

  function formatDate(iso) {
    if (!iso) return '—';
    try {
      const d = new Date(iso);
      return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    } catch {
      return iso;
    }
  }

  async function fetchCases() {
    const params = new URLSearchParams();
    params.set('withSummary', 'true');
    params.set('submittedOnly', 'true');
    if (filterStatus.value) params.set('status', filterStatus.value);
    if (filterVisaType.value) params.set('visaType', filterVisaType.value);
    if (filterCountry.value) params.set('country', filterCountry.value);
    if (searchInput.value.trim()) params.set('search', searchInput.value.trim());

    const res = await fetch(`${apiBase}/api/cases?${params}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) throw new Error('Failed to fetch cases');
    const data = await res.json();
    return data.cases || [];
  }

  function filterCasesLocally(cases) {
    const search = searchInput.value.trim().toLowerCase();
    if (!search) return cases;
    return cases.filter((c) => {
      const name = (c.applicantName || '').toLowerCase();
      const visa = (c.visaType || '').toLowerCase();
      const country = (c.destinationCountry || '').toLowerCase();
      const embassy = (c.embassyLocation || '').toLowerCase();
      const id = (c.id || '').toLowerCase();
      return name.includes(search) || visa.includes(search) || country.includes(search) || embassy.includes(search) || id.includes(search);
    });
  }

  function renderTable(cases) {
    const filtered = filterCasesLocally(cases);
    totalCount.textContent = cases.length;
    filteredCount.textContent = filtered.length;

    if (filtered.length === 0) {
      submissionsBody.innerHTML = '<tr class="empty-row"><td colspan="6">No submissions match your filters.</td></tr>';
      return;
    }

    submissionsBody.innerHTML = filtered.map((c) => {
      const isSelected = selectedCaseId === c.id;
      return `
        <tr data-case-id="${escapeHtml(c.id)}" class="${isSelected ? 'selected' : ''}">
          <td><strong>${escapeHtml(c.applicantName)}</strong></td>
          <td>${escapeHtml(c.visaType)}</td>
          <td>${escapeHtml(c.destinationCountry)}</td>
          <td>${escapeHtml(c.embassyLocation)}</td>
          <td>${statusBadge(c.status)}</td>
          <td>${formatDate(c.created_at)}</td>
        </tr>
      `;
    }).join('');

    submissionsBody.querySelectorAll('tr[data-case-id]').forEach((row) => {
      row.addEventListener('click', () => selectCase(row.dataset.caseId));
    });
  }

  async function selectCase(caseId) {
    selectedCaseId = caseId;
    document.querySelectorAll('.submissions-table tbody tr.selected').forEach((r) => r.classList.remove('selected'));
    const row = document.querySelector(`.submissions-table tbody tr[data-case-id="${caseId}"]`);
    if (row) row.classList.add('selected');

    detailPlaceholder.hidden = true;
    detailContent.hidden = false;

    const c = allCases.find((x) => x.id === caseId) || {};
    document.getElementById('detailApplicant').textContent = c.applicantName || '—';
    document.getElementById('detailCaseId').textContent = `Case ${caseId}`;

    document.getElementById('aiSummary').textContent = 'Loading AI summary…';
    document.getElementById('customerChoice').innerHTML = '<span class="choice-badge">—</span>';
    document.getElementById('altVisaTypes').innerHTML = '';
    document.getElementById('altCountries').innerHTML = '';
    document.getElementById('altOpportunities').innerHTML = '';

    const linkReport = document.getElementById('linkFullReport');
    linkReport.href = `/report-case/?id=${caseId}`;

    try {
      const res = await fetch(`${apiBase}/api/cases/${caseId}/alternatives`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to load alternatives');
      const alt = await res.json();

      document.getElementById('aiSummary').textContent = alt.summary || 'No summary available.';

      const choice = alt.customerChoice || {};
      document.getElementById('choiceVisa').textContent = choice.visaType || '—';
      document.getElementById('choiceCountry').textContent = choice.country || '—';
      const embassyEl = document.getElementById('choiceEmbassy');
      if (choice.embassyLocation) {
        embassyEl.textContent = `Embassy: ${choice.embassyLocation}`;
        embassyEl.hidden = false;
      } else {
        embassyEl.hidden = true;
      }

      const visaList = document.getElementById('altVisaTypes');
      (alt.alternateVisaTypes || []).forEach((v) => {
        const li = document.createElement('li');
        li.innerHTML = `<strong>${escapeHtml(v.visaType)} — ${escapeHtml(v.country)}</strong><span class="reason">${escapeHtml(v.reason)}</span>${v.matchScore ? `<span class="match-score">Match: ${v.matchScore}%</span>` : ''}`;
        visaList.appendChild(li);
      });
      if ((alt.alternateVisaTypes || []).length === 0) {
        visaList.innerHTML = '<li class="empty">No alternate visa types suggested.</li>';
      }

      const countryList = document.getElementById('altCountries');
      (alt.alternateCountries || []).forEach((co) => {
        const li = document.createElement('li');
        li.innerHTML = `<strong>${escapeHtml(co.country)} — ${escapeHtml(co.suggestedVisaType)}</strong><span class="reason">${escapeHtml(co.reason)}</span>${co.matchScore ? `<span class="match-score">Match: ${co.matchScore}%</span>` : ''}`;
        countryList.appendChild(li);
      });
      if ((alt.alternateCountries || []).length === 0) {
        countryList.innerHTML = '<li class="empty">No alternate countries suggested.</li>';
      }

      const oppList = document.getElementById('altOpportunities');
      (alt.opportunities || []).forEach((o) => {
        const li = document.createElement('li');
        li.innerHTML = `<strong>${escapeHtml(o.name)} (${escapeHtml(o.type)})</strong><span class="reason">${escapeHtml(o.reason)}</span>`;
        oppList.appendChild(li);
      });
      if ((alt.opportunities || []).length === 0) {
        oppList.innerHTML = '<li class="empty">No opportunities suggested.</li>';
      }
    } catch (err) {
      document.getElementById('aiSummary').textContent = 'Failed to load AI alternatives: ' + (err.message || 'Unknown error');
    }
  }

  async function loadAndRender() {
    submissionsBody.innerHTML = '<tr class="empty-row"><td colspan="6">Loading…</td></tr>';
    try {
      allCases = await fetchCases();
      renderTable(allCases);
    } catch (err) {
      submissionsBody.innerHTML = `<tr class="empty-row"><td colspan="6">Error: ${escapeHtml(err.message)}</td></tr>`;
    }
  }

  btnApply.addEventListener('click', loadAndRender);
  btnReset.addEventListener('click', () => {
    searchInput.value = '';
    filterStatus.value = '';
    filterVisaType.value = '';
    filterCountry.value = '';
    loadAndRender();
  });
  searchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') loadAndRender();
  });

  loadAndRender();
})();
