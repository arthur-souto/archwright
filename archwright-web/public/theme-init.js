(function () {
  var theme = null;

  try {
    theme = window.localStorage.getItem('aw.theme');
  } catch (error) {
    theme = null;
  }

  if (theme !== 'light' && theme !== 'dark') {
    theme = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  document.documentElement.setAttribute('data-theme', theme);

  var locale = null;

  try {
    locale = window.localStorage.getItem('aw.locale');
  } catch (error) {
    locale = null;
  }

  document.documentElement.setAttribute('lang', locale === 'pt-BR' ? 'pt-BR' : 'en');
})();
