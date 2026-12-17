(() => {
  'use strict';
  // Pages is static. Only a deployment with a same-origin collector opts in.
  const local = ['127.0.0.1', 'localhost', '[::1]'].includes(location.hostname);
  if ((!local && !document.currentScript?.hasAttribute('data-collect')) ||
      navigator.globalPrivacyControl || navigator.doNotTrack === '1') return;

  const product = {'omp-settings-ru': 'settings', 'omp-statusline-studio': 'studio'}[location.pathname.split('/')[1]];
  const requested = new URLSearchParams(location.search).get('lang');
  if (!product && ['en', 'ru'].includes(requested) && requested !== document.documentElement.lang) return;
  const products = new Set(['studio', 'settings', 'xlsx', 'lens']);
  const events = new Set(['page_view', 'product_open', 'demo_start', 'builder_change',
    'preset_download', 'install_open', 'install_copy', 'orca_catalog_open', 'report_open']);
  const ref = document.referrer ? new URL(document.referrer).hostname : '';
  const source = !ref ? 'direct' : ref === location.hostname ? 'site' : ref === 'github.com' ? 'github' : 'other';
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
