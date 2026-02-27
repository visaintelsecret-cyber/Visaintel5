/**
 * Admin-only nav: hide API Config & AI Training from non-admin sidebar
 */
(function () {
  try {
    const user = JSON.parse(localStorage.getItem('visaintel_user') || '{}');
    if (user.role !== 'admin') {
      document.querySelectorAll('a[href="/api-config/"], a[href="/ai-training/"]').forEach((el) => {
        const item = el.closest('.sidebar-item');
        if (item) item.style.display = 'none';
      });
    }
  } catch (_) {}
})();
