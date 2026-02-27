/**
 * Email Summary Preview — Shows the email sent to client after outcome is logged.
 * Requires: ?case=<caseId> and staff auth.
 */

(function () {
  const apiBase = window.VISAINTEL_API_URL || '';
  const params = new URLSearchParams(window.location.search);
  const caseId = params.get('case');

  const loading = document.getElementById('loading');
  const error = document.getElementById('error');
  const previewInner = document.getElementById('previewInner');
  const backLink = document.getElementById('backLink');

  function showError(msg) {
    loading.hidden = true;
    error.hidden = false;
    error.textContent = msg;
  }

  function setBackLink(id) {
    if (backLink && id) backLink.href = `/report-case/?id=${id}`;
  }

  if (!caseId) {
    loading.hidden = true;
    previewInner.innerHTML = '<div class="no-case">No case specified. <a href="/dashboard-staff/">Go to Dashboard</a> and open a case with outcome logged, then use the Email Summary link.</div>';
    return;
  }

  setBackLink(caseId);

  const token = localStorage.getItem('visaintel_access_token');
  if (!token) {
    showError('Please log in to view the email preview.');
    window.location.href = '/login-access/?redirect=' + encodeURIComponent(window.location.href);
    return;
  }

  function fetchPreview(demo, determination) {
    const params = new URLSearchParams();
    if (demo) params.set('demo', '1');
    if (determination && demo) params.set('determination', determination);
    const url = `${apiBase}/api/cases/${caseId}/email-preview${params.toString() ? '?' + params : ''}`;
    return fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  }

  function renderPreview(html, isDemo, determination) {
    const iframe = document.createElement('iframe');
    iframe.sandbox = 'allow-same-origin';
    iframe.srcdoc = html;
    previewInner.innerHTML = '';
    if (isDemo) {
      const demoBanner = document.createElement('div');
      demoBanner.className = 'demo-banner';
      demoBanner.innerHTML = '<strong>Sample preview</strong> — This is the email format. The actual email is sent only after you log an outcome (Approved/Refused) on the report page.';
      demoBanner.style.cssText = 'background:#fef08a;color:#0f172a;padding:0.75rem 1rem;font-size:0.8125rem;border-radius:6px;margin-bottom:1rem;';
      previewInner.appendChild(demoBanner);
    }
    previewInner.appendChild(iframe);
    if (isDemo) {
      const sampleToggle = document.getElementById('sampleToggle');
      if (sampleToggle) {
        sampleToggle.hidden = false;
        sampleToggle.querySelectorAll('.toggle-btn').forEach((btn) => {
          btn.classList.toggle('active', btn.dataset.determination === (determination || 'approved'));
        });
        sampleToggle.onclick = (e) => {
          const btn = e.target.closest('.toggle-btn');
          if (!btn || btn.classList.contains('active')) return;
          const det = btn.dataset.determination;
          if (det) loadDemoSample(det);
        };
      }
    }
  }

  function loadDemoSample(determination) {
    loading.hidden = false;
    error.hidden = true;
    fetchPreview(true, determination)
      .then((res) => res.ok ? res.text() : Promise.reject(new Error('Failed')))
      .then((html) => {
        loading.hidden = true;
        renderPreview(html, true, determination);
      })
      .catch(() => {
        loading.hidden = true;
        showError('Failed to load sample.');
      });
  }

  fetchPreview(false)
    .then((res) => {
      if (res.status === 401) {
        showError('Session expired. Please log in again.');
        setTimeout(() => { window.location.href = '/login-access/'; }, 1500);
        return { status: 401 };
      }
      if (res.status === 404) {
        return fetchPreview(true, 'approved').then((demoRes) => {
          if (demoRes.ok) return demoRes.text().then((html) => ({ status: 200, html, isDemo: true, determination: 'approved' }));
          return { status: 404 };
        });
      }
      if (!res.ok) {
        showError('Failed to load preview.');
        return { status: res.status };
      }
      return res.text().then((html) => ({ status: 200, html }));
    })
    .then((result) => {
      loading.hidden = true;
      if (!result || result.status === 401) return;
      if (result.status === 404) {
        showError('No outcome logged for this case. The email summary is sent only after an outcome (Approved/Refused) is logged.');
        return;
      }
      if (result.status !== 200 || !result.html) return;
      renderPreview(result.html, result.isDemo, result.determination);
    })
    .catch(() => {
      showError('Network error. Please try again.');
    });
})();
