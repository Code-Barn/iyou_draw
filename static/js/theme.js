document.addEventListener('DOMContentLoaded', function() {
  var btn = document.getElementById('theme-toggle');
  if (!btn) return;
  btn.addEventListener('click', function(e) {
    e.preventDefault();
    var isDark = document.documentElement.classList.toggle('dark');
    try {
      localStorage.setItem('draw_theme', isDark ? 'dark' : 'light');
    } catch (err) {}
  });
});
