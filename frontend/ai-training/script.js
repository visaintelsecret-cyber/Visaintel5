/**
 * AI Training Terminal — Admin only: add OpenAI key in API Config, then train here
 */

(function () {
  const token = localStorage.getItem('visaintel_access_token');
  if (!token) {
    window.location.href = '/login-access/';
    return;
  }
  const user = JSON.parse(localStorage.getItem('visaintel_user') || '{}');
  if (user.role !== 'admin') {
    window.location.href = '/dashboard-staff/?msg=Admin+only%3A+API+keys+and+AI+training';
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

  const apiBase = window.VISAINTEL_API_URL || '';

  // Ingestion tabs
  document.querySelectorAll('.ingestion-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.ingestion-tab').forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      const id = tab.dataset.tab;
      const form = document.getElementById('ingestionForm');
      if (id === 'url') {
        form.innerHTML = `
          <div class="form-group">
            <label>Source Target URL</label>
            <input type="url" class="form-input" id="ingestUrl" placeholder="https://embassy-updates.gov/schen" value="https://embassy-updates.gov/schen">
          </div>
          <div class="form-group">
            <label>Internal Label</label>
            <input type="text" class="form-input" id="ingestLabel" placeholder="e.g. Official Policy Q3 2024" value="Official Policy Q3 2024">
          </div>
          <div class="form-row form-row-2">
            <div class="form-group">
              <label>Country</label>
              <input type="text" class="form-input" id="ingestCountry" placeholder="e.g. UK, Nigeria">
            </div>
            <div class="form-group">
              <label>Visa Type</label>
              <input type="text" class="form-input" id="ingestVisaType" placeholder="e.g. Schengen, B1/B2">
            </div>
          </div>
          <div class="form-row form-row-2">
            <div class="form-group">
              <label>Effective Date</label>
              <input type="date" class="form-input" id="ingestEffectiveDate">
            </div>
            <div class="form-group">
              <label>Source Reliability</label>
              <select class="form-input" id="ingestReliability">
                <option value="high">High</option>
                <option value="medium" selected>Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
          </div>
          <button type="button" class="btn-primary btn-queue"><span class="material-symbols-outlined">add</span> Queue Ingestion</button>
        `;
        form.querySelector('.btn-queue')?.addEventListener('click', () => queueIngestion('url', form));
      } else if (id === 'pdf') {
        form.innerHTML = `
          <div class="form-group">
            <label>Upload PDF / DOCX</label>
            <input type="file" class="form-input" accept=".pdf,.docx">
          </div>
          <div class="form-group">
            <label>Internal Label</label>
            <input type="text" class="form-input" id="ingestPdfLabel" placeholder="e.g. Embassy Protocol Q3">
          </div>
          <div class="form-row form-row-2">
            <div class="form-group">
              <label>Country</label>
              <input type="text" class="form-input" id="ingestCountry" placeholder="e.g. UK">
            </div>
            <div class="form-group">
              <label>Visa Type</label>
              <input type="text" class="form-input" id="ingestVisaType" placeholder="e.g. Schengen">
            </div>
          </div>
          <div class="form-row form-row-2">
            <div class="form-group">
              <label>Effective Date</label>
              <input type="date" class="form-input" id="ingestEffectiveDate">
            </div>
            <div class="form-group">
              <label>Source Reliability</label>
              <select class="form-input" id="ingestReliability">
                <option value="high">High</option>
                <option value="medium" selected>Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
          </div>
          <button type="button" class="btn-primary btn-queue"><span class="material-symbols-outlined">add</span> Queue Ingestion</button>
        `;
        form.querySelector('.btn-queue')?.addEventListener('click', () => queueIngestion('pdf', form));
      } else if (id === 'text') {
        form.innerHTML = `
          <div class="form-group">
            <label>Raw Text</label>
            <textarea class="form-input" rows="6" placeholder="Paste or type content for vectorization..."></textarea>
          </div>
          <div class="form-group">
            <label>Internal Label</label>
            <input type="text" class="form-input" id="ingestTextLabel" placeholder="e.g. Policy Excerpt">
          </div>
          <div class="form-row form-row-2">
            <div class="form-group">
              <label>Country</label>
              <input type="text" class="form-input" id="ingestCountry" placeholder="e.g. UK">
            </div>
            <div class="form-group">
              <label>Visa Type</label>
              <input type="text" class="form-input" id="ingestVisaType" placeholder="e.g. Schengen">
            </div>
          </div>
          <div class="form-row form-row-2">
            <div class="form-group">
              <label>Effective Date</label>
              <input type="date" class="form-input" id="ingestEffectiveDate">
            </div>
            <div class="form-group">
              <label>Source Reliability</label>
              <select class="form-input" id="ingestReliability">
                <option value="high">High</option>
                <option value="medium" selected>Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
          </div>
          <button type="button" class="btn-primary btn-queue"><span class="material-symbols-outlined">add</span> Queue Ingestion</button>
        `;
        form.querySelector('.btn-queue')?.addEventListener('click', () => queueIngestion('text', form));
      } else {
        form.innerHTML = `
          <div class="form-group">
            <label>API Endpoint URL</label>
            <input type="url" class="form-input" id="ingestApiUrl" placeholder="https://api.example.com/feed">
          </div>
          <div class="form-group">
            <label>Internal Label</label>
            <input type="text" class="form-input" id="ingestApiLabel" placeholder="e.g. Embassy API Feed">
          </div>
          <div class="form-row form-row-2">
            <div class="form-group">
              <label>Country</label>
              <input type="text" class="form-input" id="ingestCountry" placeholder="e.g. UK">
            </div>
            <div class="form-group">
              <label>Visa Type</label>
              <input type="text" class="form-input" id="ingestVisaType" placeholder="e.g. Schengen">
            </div>
          </div>
          <div class="form-row form-row-2">
            <div class="form-group">
              <label>Effective Date</label>
              <input type="date" class="form-input" id="ingestEffectiveDate">
            </div>
            <div class="form-group">
              <label>Source Reliability</label>
              <select class="form-input" id="ingestReliability">
                <option value="high">High</option>
                <option value="medium" selected>Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
          </div>
          <button type="button" class="btn-primary btn-queue"><span class="material-symbols-outlined">add</span> Queue Ingestion</button>
        `;
        form.querySelector('.btn-queue')?.addEventListener('click', () => queueIngestion('api', form));
      }
    });
  });

  async function queueIngestion(type, formEl) {
    const form = formEl || document.getElementById('ingestionForm');
    const getVal = (id) => { const el = form?.querySelector(`#${id}`); return el?.value?.trim?.() || ''; };
    const urlVal = type === 'url' ? getVal('ingestUrl') : type === 'api' ? getVal('ingestApiUrl') : '';
    const labelVal = getVal('ingestLabel') || getVal('ingestApiLabel') || getVal('ingestPdfLabel') || getVal('ingestTextLabel');
    const payload = {
      source_type: type,
      source_url: urlVal || null,
      internal_label: labelVal || null,
      country: getVal('ingestCountry') || null,
      visa_type: getVal('ingestVisaType') || null,
      effective_date: getVal('ingestEffectiveDate') || null,
      source_reliability: getVal('ingestReliability') || 'medium',
    };
    try {
      const res = await fetch(`${apiBase}/api/training-ingestions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        appendLog('INFO', `Queued ${type} ingestion (tagged: ${payload.country || '—'}, ${payload.visa_type || '—'}).`);
        loadQueue();
      } else {
        appendLog('WARN', 'Ingestion queue failed.');
      }
    } catch (e) {
      appendLog('WARN', 'Ingestion queue failed. ' + (e.message || ''));
    }
  }

  // Queue Ingestion button (initial)
  document.querySelector('.btn-queue')?.addEventListener('click', () => queueIngestion('url', document.getElementById('ingestionForm')));

  // Initiate Bulk Training
  document.querySelector('.btn-bulk-training')?.addEventListener('click', async () => {
    try {
      const res = await fetch(`${apiBase}/api/similarity/update-clusters`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        appendLog('SUCCESS', 'Cluster centroids updated from outcome-logged cases.');
      } else {
        appendLog('WARN', 'Cluster update requires senior/admin role.');
      }
    } catch (e) {
      appendLog('WARN', 'Cluster update failed. ' + (e.message || ''));
    }
  });

  // Append to logs
  function appendLog(level, msg) {
    const pre = document.getElementById('logsConsole');
    if (!pre) return;
    const time = new Date().toTimeString().slice(0, 8);
    const line = `[${time}] ${level.padEnd(7)} ${msg}\n`;
    pre.textContent += line;
    pre.scrollTop = pre.scrollHeight;
  }

  // Load model versions (for display)
  fetch(`${apiBase}/api/model-versions`, { headers: { Authorization: `Bearer ${token}` } })
    .then((r) => (r.ok ? r.json() : null))
    .then((data) => {
      if (data?.versions?.length) {
        const v = data.versions[0];
        const el = document.querySelector('.logs-version');
        if (el && v.version_id) el.textContent = `v${v.version_id || '4.0.2'}-stable`;
      }
    })
    .catch(() => {});

  // Load and render training queue
  async function loadQueue() {
    const tbody = document.getElementById('queueBody');
    if (!tbody) return;
    try {
      const res = await fetch(`${apiBase}/api/training-ingestions`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to load queue');
      const data = await res.json();
      const ingestions = data.ingestions || [];
      renderQueue(tbody, ingestions);
      updateQueueStats(ingestions);
    } catch (e) {
      tbody.innerHTML = '<tr class="queue-empty"><td colspan="5">Failed to load queue.</td></tr>';
      appendLog('WARN', 'Queue load failed. ' + (e.message || ''));
    }
  }

  function reliabilityScore(rel) {
    if (rel === 'high') return 0.95;
    if (rel === 'low') return 0.5;
    return 0.75;
  }

  function renderQueue(tbody, ingestions) {
    if (ingestions.length === 0) {
      tbody.innerHTML = '<tr class="queue-empty"><td colspan="5">No ingestions in queue. Add one above.</td></tr>';
      return;
    }
    tbody.innerHTML = ingestions.map((ing) => {
      const sourceId = (ing.internal_label || ing.id?.slice(0, 8) || 'ING').toUpperCase().replace(/\s/g, '-');
      const tags = [ing.country, ing.visa_type].filter(Boolean).map((t) => `<span class="entity-tag">${escapeHtml(t)}</span>`).join('');
      const score = reliabilityScore(ing.source_reliability);
      const pct = Math.round(score * 100);
      const scoreClass = pct >= 85 ? 'high' : pct >= 60 ? 'medium' : 'low';
      const statusHtml = getStatusHtml(ing);
      return `
        <tr data-id="${escapeHtml(ing.id)}">
          <td class="source-id">${escapeHtml(sourceId)}</td>
          <td>${tags || '<span class="entity-tag">—</span>'}</td>
          <td><span class="score">${score.toFixed(2)}</span><div class="score-bar"><div class="score-fill ${scoreClass}" style="width:${pct}%"></div></div></td>
          <td>${statusHtml}</td>
          <td>
            <div class="action-cell">
              <button class="action-btn" title="Menu" data-id="${escapeHtml(ing.id)}" aria-haspopup="true">⋮</button>
              <div class="action-menu" id="menu-${escapeHtml(ing.id)}" role="menu" hidden>
                <button type="button" class="action-menu-item" data-action="view" data-id="${escapeHtml(ing.id)}">View Details</button>
                <button type="button" class="action-menu-item" data-action="cancel" data-id="${escapeHtml(ing.id)}">Cancel</button>
              </div>
            </div>
          </td>
        </tr>
      `;
    }).join('');
    bindActionMenus(tbody);
  }

  function getStatusHtml(ing) {
    const s = (ing.status || 'pending').toLowerCase();
    if (s === 'completed') {
      return '<span class="status-complete"><span class="material-symbols-outlined">check_circle</span> Training Completed</span>';
    }
    if (s === 'failed') {
      return '<span class="status-failed"><span class="material-symbols-outlined">error</span> Failed</span>';
    }
    if (s === 'processing') {
      return '<span class="status-progress"><span class="progress-bar" style="width:50%"></span>Processing…</span>';
    }
    return '<span class="status-pending">Pending</span>';
  }

  function escapeHtml(s) {
    if (s == null) return '';
    const div = document.createElement('div');
    div.textContent = String(s);
    return div.innerHTML;
  }

  function updateQueueStats(ingestions) {
    const processing = ingestions.filter((i) => (i.status || '').toLowerCase() === 'processing').length;
    const pending = ingestions.filter((i) => (i.status || '').toLowerCase() === 'pending').length;
    const procEl = document.getElementById('queueProcessing');
    const pendEl = document.getElementById('queuePending');
    const pendCountEl = document.getElementById('pendingCount');
    if (procEl) procEl.textContent = processing;
    if (pendEl) pendEl.textContent = pending;
    if (pendCountEl) pendCountEl.textContent = pending;
  }

  function bindActionMenus(tbody) {
    tbody.querySelectorAll('.action-btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.dataset.id;
        const menu = document.getElementById(`menu-${id}`);
        const wasOpen = menu && !menu.hidden;
        document.querySelectorAll('.action-menu').forEach((m) => { m.hidden = true; });
        if (menu && !wasOpen) menu.hidden = false;
      });
    });
    tbody.querySelectorAll('.action-menu-item').forEach((item) => {
      item.addEventListener('click', async (e) => {
        e.stopPropagation();
        const action = item.dataset.action;
        const id = item.dataset.id;
        document.querySelectorAll('.action-menu').forEach((m) => { m.hidden = true; });
        if (action === 'view') {
          try {
            const res = await fetch(`${apiBase}/api/training-ingestions/${id}`, { headers: { Authorization: `Bearer ${token}` } });
            const ing = res.ok ? await res.json() : null;
            const details = ing ? `Type: ${ing.source_type}\nURL: ${ing.source_url || '—'}\nLabel: ${ing.internal_label || '—'}\nCountry: ${ing.country || '—'}\nVisa: ${ing.visa_type || '—'}\nReliability: ${ing.source_reliability || '—'}\nStatus: ${ing.status || '—'}\nCreated: ${ing.created_at || '—'}` : 'Not found';
            alert(details);
          } catch (err) {
            appendLog('WARN', 'View details failed.');
          }
        } else if (action === 'cancel') {
          try {
            const res = await fetch(`${apiBase}/api/training-ingestions/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
            if (res.ok) {
              appendLog('INFO', 'Ingestion cancelled.');
              loadQueue();
            } else appendLog('WARN', 'Cancel failed.');
          } catch (err) {
            appendLog('WARN', 'Cancel failed. ' + (err.message || ''));
          }
        }
      });
    });
  }

  document.addEventListener('click', () => {
    document.querySelectorAll('.action-menu').forEach((m) => { m.hidden = true; });
  });

  // Flush Queue (pending only)
  document.querySelector('.queue-actions .btn-outline')?.addEventListener('click', async function flushHandler() {
    if (this.textContent.includes('Flush')) {
      if (!confirm('Remove all pending ingestions from the queue?')) return;
      try {
        const res = await fetch(`${apiBase}/api/training-ingestions/flush-pending`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok) {
          appendLog('INFO', `Flushed ${data.deleted ?? 0} pending ingestion(s).`);
          loadQueue();
        }
      } catch (e) {
        appendLog('WARN', 'Flush failed. ' + (e.message || ''));
      }
    }
  });

  // Export Report
  document.querySelectorAll('.queue-actions .btn-outline')[1]?.addEventListener('click', async function exportHandler() {
    if (this.textContent.includes('Export')) {
      try {
        const res = await fetch(`${apiBase}/api/training-ingestions?limit=100`, { headers: { Authorization: `Bearer ${token}` } });
        const data = await res.ok ? res.json() : { ingestions: [] };
        const blob = new Blob([JSON.stringify(data.ingestions || [], null, 2)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `training-ingestions-${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(a.href);
        appendLog('INFO', 'Export downloaded.');
      } catch (e) {
        appendLog('WARN', 'Export failed. ' + (e.message || ''));
      }
    }
  });

  loadQueue();
})();
