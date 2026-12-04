(function () {
    var mode = 'system';
    try {
        var saved = localStorage.getItem('sp_theme');
        if (['light', 'dark', 'system'].indexOf(saved) >= 0) mode = saved;
        if (localStorage.getItem('sp_sidebar_collapsed') === '1') document.documentElement.dataset.sidebar = 'collapsed';
    } catch (error) { /* Browser storage is optional. */ }
    var dark = mode === 'dark' || (mode === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
    document.documentElement.dataset.theme = mode;
})();
