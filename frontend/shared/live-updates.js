/**
 * Live Updates — fetches real-time data from API and populates the live ticker
 * Used on staff pages (dashboard, access-control, etc.) when user is authenticated
 */
(function () {
  const track = document.querySelector('.live-ticker-track');
  if (!track) return;

  const token = localStorage.getItem('visaintel_access_token');
  if (!token) return;

  const apiBase = window.VISAINTEL_API_URL || '';

  function renderItems(items) {
    if (!items || items.length === 0) return;
    const fragment = document.createDocumentFragment();
    // Duplicate for seamless infinite scroll
    [...items, ...items].forEach(function (item) {
      const span = document.createElement('span');
      span.className = 'live-item';
      span.innerHTML = '<span class="live-dot"></span> ' + escapeHtml(String(item.text || '').trim() || '—');
      fragment.appendChild(span);
    });
    track.innerHTML = '';
    track.appendChild(fragment);
  }

  function escapeHtml(s) {
    const div = document.createElement('div');
    div.textContent = s;
    return div.innerHTML;
  }

  async function fetchLiveUpdates() {
    try {
      const res = await fetch(apiBase + '/api/live-updates?limit=12', {
        headers: { 'Authorization': 'Bearer ' + token },
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data.items && Array.isArray(data.items)) {
        renderItems(data.items);
      }
    } catch (_) {
      // Keep existing static content on error
    }
  }

  fetchLiveUpdates();
  // Refresh every 60 seconds
  setInterval(fetchLiveUpdates, 60000);
})();
