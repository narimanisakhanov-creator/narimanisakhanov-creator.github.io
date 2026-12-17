(() => {
  'use strict';
  const local = ['127.0.0.1', 'localhost', '[::1]'].includes(location.hostname);
  const pages = location.origin === 'https://narimanisakhanov-creator.github.io';
  if (!local && !pages && !document.currentScript?.hasAttribute('data-collect')) return;
  const tag = 'G-5GHJT71VE5';
  const consentKey = 'jimmy:analytics:v1';
  const lang = document.documentElement.lang === 'ru' ? 'ru' : 'en';
  // GA4 can attach the original query to dl even with an explicit page_location.
  const query = pages && location.search !== '';
  const blocked = query || navigator.globalPrivacyControl || navigator.doNotTrack === '1';
  let enabled = false;
  let expires = 0;
  let expiryTimer;
  let recheck;
  const lifetime = 90 * 86400;
  if (blocked && !pages) return;
  if (pages && !['/', '/index.html', '/en.html', '/omp-settings-ru/', '/omp-settings-ru/index.html',
    '/omp-settings-ru/en.html', '/omp-statusline-studio/', '/omp-statusline-studio/index.html',
    '/omp-statusline-studio/ru.html'].includes(location.pathname)) return;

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
  function gtag() { window.dataLayer.push(arguments); }
  function start() {
    if (enabled || blocked) return;
    enabled = true;
    window['ga-disable-' + tag] = false;
    scheduleExpiry();
    if (window.dataLayer) {
      record('page_view', product || 'portfolio');
      return;
    }
    window.dataLayer = [];
    gtag('consent', 'default', {analytics_storage: 'granted', ad_storage: 'denied',
      ad_user_data: 'denied', ad_personalization: 'denied'});
    gtag('js', new Date());
    gtag('config', tag, {send_page_view: false, allow_google_signals: false,
      allow_ad_personalization_signals: false, cookie_domain: location.hostname,
      cookie_expires: Math.max(1, Math.floor((expires - Date.now()) / 1000)), cookie_update: false,
      page_location: location.origin + location.pathname, page_referrer: location.origin + '/',
      page_title: `Jimmy Neutron | ${product || 'portfolio'} | ${lang}`});
    const script = document.createElement('script');
    script.async = true;
    script.referrerPolicy = 'no-referrer';
    script.src = `https://www.googletagmanager.com/gtag/js?id=${tag}`;
    document.head.append(script);
    record('page_view', product || 'portfolio');
  }
  function scheduleExpiry() {
    clearTimeout(expiryTimer);
    expiryTimer = setTimeout(recheck, Math.min(86400000, Math.max(0, expires - Date.now())));
  }
  function stop() {
    window['ga-disable-' + tag] = true;
    clearTimeout(expiryTimer);
    enabled = false;
    for (const name of ['_ga', '_ga_' + tag.slice(2)]) {
      document.cookie = `${name}=; Max-Age=0; Path=/; Secure`;
      document.cookie = `${name}=; Max-Age=0; Path=/; Domain=${location.hostname}; Secure`;
    }
  }
  function preferences() {
    const ru = lang === 'ru';
    const panel = document.createElement('section');
    panel.style.cssText = 'max-width:60rem;margin:1rem auto;padding:1rem;font:14px/1.5 system-ui;color:inherit;overflow-wrap:anywhere';
    panel.setAttribute('aria-label', ru ? 'Аналитика' : 'Analytics');
    const status = document.createElement('span');
    status.setAttribute('role', 'status');
    const button = document.createElement('button');
    button.type = 'button';
    button.style.cssText = 'display:inline-block;width:auto;margin:.5rem;padding:.5rem .85rem;color:inherit;background:transparent;border:1px solid currentColor;border-radius:.5rem;font:inherit;cursor:pointer';
    const link = document.createElement('a');
    link.href = 'https://policies.google.com/privacy?hl=' + lang;
    link.rel = 'noreferrer noopener';
    link.textContent = ru ? 'Конфиденциальность Google' : 'Google privacy policy';
    const render = () => {
      status.textContent = enabled ? (ru ? 'Google Analytics включена.' : 'Google Analytics is on.') :
        (ru ? 'Аналитика выключена.' : 'Analytics is off.');
      button.textContent = enabled ? (ru ? 'Отключить' : 'Disable') : (ru ? 'Разрешить аналитику' : 'Allow analytics');
    };
    panel.append(status, ru ? ' С согласия Google получает данные о просмотрах, действиях и устройстве. Cookie до 90 дней. Выбор действует на всех страницах витрины. ' :
      ' With permission, Google receives page views, interactions and device data. Cookies last up to 90 days. Your choice applies across this portfolio. ', link, button);
    document.body.append(panel);
    function unavailable() {
      stop();
      button.remove();
      status.textContent = ru ? 'Аналитика заблокирована браузером.' : 'Analytics blocked by browser settings.';
    }
    if (query) {
      button.remove();
      status.textContent = ru ? 'Аналитика отключена для адресов с параметрами.' : 'Analytics is off for URLs with a query string.';
      return;
    }
    if (blocked) return unavailable();
    function allowed() {
      try { expires = Number(localStorage.getItem(consentKey)); }
      catch { return false; }
      const remaining = expires - Date.now();
      return remaining > 0 && remaining <= lifetime * 1000;
    }
    recheck = () => {
      if (!enabled) return;
      if (allowed()) scheduleExpiry();
      else {
        stop();
        render();
      }
    };
    if (allowed()) start();
    render();
    button.addEventListener('click', () => {
      try {
        if (enabled) {
          stop();
          localStorage.removeItem(consentKey);
          render();
          return;
        }
        expires = Date.now() + lifetime * 1000;
        localStorage.setItem(consentKey, String(expires));
      } catch { return unavailable(); }
      start();
      render();
    });
    window.addEventListener('pageshow', recheck);
    document.addEventListener('visibilitychange', recheck);
    window.addEventListener('storage', e => {
      if (!e.key || e.key === consentKey) recheck();
    });
  }
  function record(event, item) {
    if (!events.has(event) || !(products.has(item) || (event === 'page_view' && item === 'portfolio'))) return;
    if (pages) {
      if (enabled) recheck();
      if (enabled) gtag('event', event, {product: item, site_lang: lang, entry_channel: source});
      return;
    }
    fetch('/_metrics', {method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer',
      redirect: 'error', keepalive: true, headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({event, product: item, lang, source})}).catch(() => {});
  }
  document.addEventListener('jimmy:metric', ({detail}) => record(detail?.event, product || detail?.product));
  if (pages) preferences();
  else record('page_view', product || 'portfolio');
})();
