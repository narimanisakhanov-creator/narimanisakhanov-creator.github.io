(() => {
  const endpoint = document.currentScript.dataset.endpoint;
  const button = document.querySelector('#souvenir');
  if (!endpoint || button.hidden) return;

  const caption = document.querySelector('#souvenir-count');
  const key = 'nariman.souvenir.v1';
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
  let id, confirmed = false, pending = false, displayed = -1;

  function save() {
    try {
      localStorage.setItem(key, JSON.stringify({id, confirmed}));
    } catch {
      // Keep the same ID and confirmation in memory if storage is unavailable.
    }
  }

  function identify() {
    if (id) return;
    try {
      const saved = JSON.parse(localStorage.getItem(key));
      if (typeof saved?.id === 'string' && uuid.test(saved.id)) {
        id = saved.id;
        confirmed = saved.confirmed === true;
        return;
      }
    } catch {
      // Missing access or invalid stored data: start a new browser record.
    }
    id = crypto.randomUUID();
    save();
  }

  function display(count) {
    if (count <= displayed) return;
    displayed = count;
    const number = document.createElement('span');
    number.textContent = String(count);
    if (count === 0) {
      caption.replaceChildren('Получено открыток: ', number);
      return;
    }
    const last = count % 10;
    const teens = count % 100 >= 11 && count % 100 <= 14;
    const ending = !teens && last === 1 ? 'человек получил'
      : !teens && last >= 2 && last <= 4 ? 'человека получили' : 'человек получили';
    caption.replaceChildren('Уже ', number, ` ${ending} открытку`);
  }

  async function request(record) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch(endpoint, {
        method: record ? 'POST' : 'GET',
        body: record ? id : undefined,
        credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'follow', cache: 'no-store',
        signal: controller.signal, keepalive: record
      });
      if (!response.ok) return;
      const {count, error} = await response.json();
      if (error === 'busy') return 'busy';
      if (!Number.isSafeInteger(count) || count < Number(record)) return;
      if (record) {
        confirmed = true;
        save();
      }
      display(count);
    } catch (error) {
      // A lost response need not mean a lost write. Reuse this ID on the next click.
      if (!(error instanceof TypeError || error instanceof SyntaxError || error.name === 'AbortError')) throw error;
    } finally {
      clearTimeout(timeout);
    }
  }

  button.addEventListener('click', async event => {
    if (!event.isTrusted || pending || confirmed) return;
    pending = true;
    try {
      // Only ID creation needs serialization; the sheet deduplicates concurrent posts.
      if (navigator.locks) await navigator.locks.request(key, identify).catch(identify);
      else identify();
      if (!confirmed && await request(true) === 'busy') await request(true);
    } finally {
      pending = false;
    }
  });

  const observer = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    observer.disconnect();
    request(false);
  }, {rootMargin:'400px 0px'});
  observer.observe(document.querySelector('#latte'));
})();
