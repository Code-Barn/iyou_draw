function toggleTheme() {
  var isDark = document.documentElement.classList.toggle('dark');
  try {
    localStorage.setItem('draw_theme', isDark ? 'dark' : 'light');
  } catch (e) {}
}
window.toggleTheme = toggleTheme;

document.addEventListener('DOMContentLoaded', function() {
  var btn = document.getElementById('theme-toggle');
  if (btn) {
    btn.onclick = function(e) {
      e.preventDefault();
      toggleTheme();
    };
  }
});
