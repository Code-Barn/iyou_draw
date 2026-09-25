(function() {
  function initThemeToggle() {
    var btn = document.getElementById('theme-toggle');
    if (!btn) return;
    btn.onclick = function(e) {
      e.preventDefault();
      var isDark = document.documentElement.classList.toggle('dark');
      try {
        localStorage.setItem('draw_theme', isDark ? 'dark' : 'light');
      } catch (err) {}
    };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initThemeToggle);
  } else {
    initThemeToggle();
  }

  window.toggleTheme = function() {
    var isDark = document.documentElement.classList.toggle('dark');
    try {
      localStorage.setItem('draw_theme', isDark ? 'dark' : 'light');
    } catch (err) {}
  };
})();
