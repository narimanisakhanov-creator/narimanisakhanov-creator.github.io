(() => {
  'use strict';
  // Pages is static. Only a deployment with a same-origin collector opts in.
  const local = ['127.0.0.1', 'localhost', '[::1]'].includes(location.hostname);
  if ((!local && !document.currentScript?.hasAttribute('data-collect')) ||
      navigator.globalPrivacyControl || navigator.doNotTrack === '1') return;

  const product = {'omp-settings-ru': 'settings', 'omp-statusline-studio': 'studio'}[location.pathname.split('/')[1]];
  const requested = new URLSearchParams(location.search).get('lang');
  const products = new Set(['studio', 'settings', 'xlsx', 'lens']);
  const events = new Set(['page_view', 'product_open', 'demo_start', 'builder_change',
    'preset_download', 'install_open', 'install_copy', 'orca_catalog_open', 'report_open']);
  const ref = document.referrer ? new URL(document.referrer).hostname : '';
  let source = !ref ? 'direct' : ref === location.hostname ? 'site' : ref === 'github.com' ? 'github' : 'other';
  if (!product) {
    const redirect = ['en', 'ru'].includes(requested) && requested !== document.documentElement.lang;
    const key = 'jimmy:redirect-source';
    try {
      if (redirect) {
        const target = requested === 'en' ? '/en.html' : '/';
        sessionStorage.setItem(key, `${source}|${target}|${Date.now()}`);
      } else {
        const [prior, target, started] = (sessionStorage.getItem(key) || '').split('|');
        sessionStorage.removeItem(key);
        const age = Date.now() - Number(started);
        if (source === 'site' && target === location.pathname && age >= 0 && age < 30000 &&
            ['direct', 'github', 'other'].includes(prior)) source = prior;
      }
    } catch (error) {
      if (!['SecurityError', 'QuotaExceededError'].includes(error.name)) throw error;
    }
    if (redirect) return;
  }
  function record(event, item) {
    if (!events.has(event) || !(products.has(item) || (event === 'page_view' && item === 'portfolio'))) return;
    const lang = document.documentElement.lang === 'ru' ? 'ru' : 'en';
    fetch('/_metrics', {method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer',
      redirect: 'error', keepalive: true, headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({event, product: item, lang, source})}).catch(() => {});
  }
  document.addEventListener('jimmy:metric', ({detail}) => record(detail?.event, product || detail?.product));
  record('page_view', product || 'portfolio');
})();
