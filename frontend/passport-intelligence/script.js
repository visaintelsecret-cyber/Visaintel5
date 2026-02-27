/**
 * Passport Intelligence — Global Mobility Command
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

  // Interactive Corridor Map — Leaflet + OpenStreetMap
  const CORRIDORS = [
    { origin: [52.52, 13.405], originName: 'Germany (Berlin)', target: [35.6762, 139.6503], targetName: 'Japan (Tokyo)', rate: 82, trend: 'up' },
    { origin: [52.52, 13.405], originName: 'Germany', target: [51.5074, -0.1278], targetName: 'United Kingdom (London)', rate: 76, trend: 'up' },
    { origin: [52.52, 13.405], originName: 'Germany', target: [37.5665, 126.978], targetName: 'South Korea (Seoul)', rate: 64, trend: 'stable' },
    { origin: [52.52, 13.405], originName: 'Germany', target: [59.437, 24.7536], targetName: 'Estonia (Tallinn)', rate: 58, trend: 'down' },
    { origin: [52.52, 13.405], originName: 'Germany', target: [47.3769, 8.5417], targetName: 'Switzerland (Zurich)', rate: 52, trend: 'stable' },
    { origin: [52.52, 13.405], originName: 'Germany', target: [45.4215, -75.6972], targetName: 'Canada (Ottawa)', rate: 38, trend: 'down' },
  ];

  document.getElementById('btnInitMap')?.addEventListener('click', function () {
    const placeholder = document.getElementById('mapPlaceholder');
    const mapEl = document.getElementById('corridorMap');
    if (!placeholder || !mapEl) return;

    placeholder.style.display = 'none';
    mapEl.style.display = 'block';
    mapEl.innerHTML = '';

    requestAnimationFrame(() => {
      initCorridorMap(mapEl);
    });
  });

  function initCorridorMap(mapEl) {
    if (typeof L === 'undefined') {
      mapEl.innerHTML = '<p class="map-error">Map library failed to load. Please refresh the page.</p>';
      return;
    }

    const map = L.map('corridorMap', { scrollWheelZoom: true }).setView([30, 20], 2);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19,
    }).addTo(map);

    const originIcon = L.divIcon({
      className: 'corridor-origin-marker',
      html: '<span class="marker-dot origin"></span>',
      iconSize: [16, 16],
      iconAnchor: [8, 8],
    });

    const targetIcon = (rate, trend) =>
      L.divIcon({
        className: 'corridor-target-marker',
        html: `<span class="marker-dot target rate-${trend}" title="${rate}%">${rate}%</span>`,
        iconSize: [36, 24],
        iconAnchor: [18, 12],
      });

    const originAdded = new Set();
    CORRIDORS.forEach((c) => {
      if (!originAdded.has('de')) {
        L.marker(c.origin, { icon: originIcon })
          .addTo(map)
          .bindPopup(`<strong>Origin:</strong> ${c.originName}`);
        originAdded.add('de');
      }
      L.marker(c.target, { icon: targetIcon(c.rate, c.trend) })
        .addTo(map)
        .bindPopup(`<strong>${c.targetName}</strong><br>Success rate: ${c.rate}%`);
      L.polyline([c.origin, c.target], {
        color: c.rate >= 70 ? '#16a34a' : c.rate >= 50 ? '#eab308' : '#dc2626',
        weight: 2,
        opacity: 0.7,
        dashArray: '5, 10',
      })
        .addTo(map)
        .bindPopup(`${c.originName} → ${c.targetName}: ${c.rate}%`);
    });

    map.invalidateSize();
  }
})();
