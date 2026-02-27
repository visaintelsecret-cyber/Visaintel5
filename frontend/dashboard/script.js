const user = JSON.parse(localStorage.getItem('visaintel_user') || '{}');
document.getElementById('userInfo').textContent = user.email ? `Logged in as ${user.email} (${user.role})` : 'Not authenticated';
if (!localStorage.getItem('visaintel_access_token')) {
  window.location.href = '/login-access/';
}
