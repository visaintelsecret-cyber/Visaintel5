/**
 * API Docs — Navigation, sandbox execute, code tabs
 */
(function () {
  const btnExecute = document.getElementById('btnExecute');
  const sandboxLimit = document.getElementById('sandboxLimit');
  const sandboxStatus = document.getElementById('sandboxStatus');

  document.querySelectorAll('.nav-group-toggle').forEach((btn) => {
    btn.addEventListener('click', () => {
      btn.classList.toggle('expanded');
      const items = btn.nextElementSibling;
      if (items) items.classList.toggle('collapsed');
    });
  });

  document.querySelectorAll('.code-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.code-tab').forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
    });
  });

  document.querySelector('.btn-copy')?.addEventListener('click', () => {
    const code = document.querySelector('.code-content code')?.textContent;
    if (code) {
      navigator.clipboard.writeText(code);
      const btn = document.querySelector('.btn-copy');
      const orig = btn.textContent;
      btn.textContent = 'Copied!';
      setTimeout(() => { btn.textContent = orig; }, 1500);
    }
  });

  if (btnExecute) {
    btnExecute.addEventListener('click', async () => {
      const limit = sandboxLimit?.value || '50';
      const status = sandboxStatus?.value || '';
      let url = `${window.location.origin}/api/cases?limit=${limit}`;
      if (status) url += `&status=${status}`;

      const token = localStorage.getItem('visaintel_access_token');
      if (!token) {
        alert('Please log in first to execute requests. Get your API key from the API & Keys page.');
        return;
      }

      try {
        btnExecute.disabled = true;
        btnExecute.textContent = 'Executing...';
        const res = await fetch(url, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();
        alert(`Response: ${res.status}\n\n${JSON.stringify(data, null, 2).slice(0, 500)}${JSON.stringify(data).length > 500 ? '...' : ''}`);
      } catch (err) {
        alert('Request failed: ' + err.message);
      } finally {
        btnExecute.disabled = false;
        btnExecute.textContent = 'Execute Request';
      }
    });
  }
})();
