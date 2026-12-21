(() => {
  // Settings RU: OMP 19.7.1 labels paired with their ru-catalog translations.
  const settings = [
    ['theme.dark', 'Dark Theme', 'Тёмная тема'],
    ['theme.light', 'Light Theme', 'Светлая тема'],
    ['defaultThinkingLevel', 'Thinking Level', 'Уровень рассуждений'],
    ['modelRoleStorage', 'Model Role Storage', 'Хранилище ролей моделей'],
    ['compaction.enabled', 'Auto-Compact', 'Автоуплотнение'],
    ['retry.maxRetries', 'Retry Attempts', 'Попытки повтора'],
  ];
  const normalize = text => text.trim().toLowerCase().replaceAll('ё', 'е');
  const terms = settings.map(row => normalize(row.join(' ')));

  function select(buttons, selected) {
    for (const button of buttons) button.setAttribute('aria-pressed', button === selected);
  }

  function filterRows(rows, query) {
    let found = 0;
    rows.forEach((row, i) => {
      row.hidden = !terms[i].includes(query);
      if (!row.hidden) found++;
    });
    return found;
  }

  function matchCount(found) {
    return `Найдено: ${found} из ${settings.length}`;
  }

  function highlight(cell, label, query) {
    const start = normalize(label).indexOf(query);
    if (start < 0) {
      if (cell.firstElementChild) cell.textContent = label;
      return;
    }
    const end = start + query.length;
    const mark = document.createElement('mark');
    mark.textContent = label.slice(start, end);
    cell.replaceChildren(label.slice(0, start), mark, label.slice(end));
  }

  // The preview has no editable or live nodes. The real search remains untouched underneath.
  function previewSearch(host, input) {
    const examples = ['тема', 'уровень', 'retry', 'авто', 'model'];
    const typed = host.querySelector('.cs-typing b');
    const count = host.querySelector('.cs-meter');
    const preview = host.querySelector('.cs-preview');
    const pairs = preview.querySelectorAll('.cs-pair');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const controller = new AbortController();
    const { signal } = controller;
    let visible = false;
    let timer;
    let example = 0;
    let length = 0;

    function step() {
      if (input.value) {
        stop();
        return;
      }
      const target = examples[example];
      if (length === target.length) {
        host.classList.remove('cs-playing');
        example = (example + 1) % examples.length;
        length = 0;
        timer = setTimeout(step, 650);
        return;
      }
      const query = target.slice(0, ++length);
      const found = filterRows(pairs, query);
      pairs.forEach((pair, i) => {
        if (pair.hidden) return;
        const [key, en, ru] = settings[i];
        highlight(pair.children[0], ru, query);
        highlight(pair.children[1], en, query);
        highlight(pair.children[2], key, query);
      });
      typed.textContent = query;
      count.textContent = matchCount(found);
      preview.classList.toggle('cs-original', /^[a-z]/.test(query));
      preview.classList.toggle('cs-compare', length === target.length);
      host.classList.add('cs-playing');
      timer = setTimeout(step, length === target.length ? 2550 : 185);
    }

    function sync() {
      clearTimeout(timer);
      host.classList.remove('cs-playing');
      length = 0;
      if (visible && !document.hidden && !reduced.matches && document.documentElement.dataset.motion === 'on') {
        timer = setTimeout(step, 350);
      }
    }

    function stop() {
      controller.abort();
      observer.disconnect();
      clearTimeout(timer);
      host.classList.remove('cs-playing');
    }

    const observer = new IntersectionObserver(entries => {
      if (signal.aborted) return;
      visible = entries[entries.length - 1].intersectionRatio >= 0.3;
      sync();
    }, { threshold: 0.3 });
    observer.observe(host);
    document.addEventListener('motionchange', sync, { signal });
    document.addEventListener('visibilitychange', sync, { signal });
    reduced.addEventListener('change', sync, { signal });
    for (const event of ['focusin', 'keydown', 'beforeinput', 'input', 'click']) {
      host.addEventListener(event, stop, { capture: true, signal });
    }
    return stop;
  }

  customElements.define('settings-search', class extends HTMLElement {
    connectedCallback() {
      if (this.firstElementChild) return;
      this.innerHTML = `
        <div class="cs-toolbar">
          <div class="cs-count">
            <span role="status"></span>
            <span class="cs-meter" aria-hidden="true"></span>
          </div>
          <div class="cs-choice" role="group" aria-label="Язык названий">
            <button type="button" aria-pressed="true">Русский</button>
            <button type="button" aria-pressed="false">Оригинал</button>
          </div>
        </div>
        <div class="cs-search">
          <input type="search" placeholder="Поиск: тема или theme" aria-label="Поиск на русском и английском" autocomplete="off" spellcheck="false">
          <span class="cs-typing" aria-hidden="true"><b></b>Пример</span>
        </div>
        <div class="cs-results" style="--cs-rows:${settings.length}">
          <ul>${settings.map(([key, , ru]) => `<li><span>${ru}</span><code>${key}</code></li>`).join('')}</ul>
          <button type="button" class="cs-empty" hidden>Нет совпадений. Очистить поиск</button>
          <div class="cs-preview" aria-hidden="true">
            ${settings.map(([key, en, ru]) => `<div class="cs-pair"><span lang="ru">${ru}</span><span lang="en">${en}</span><code>${key}</code></div>`).join('')}
          </div>
        </div>`;

      const input = this.querySelector('input');
      const count = this.querySelector('[role=status]');
      const rows = this.querySelectorAll('li');
      const empty = this.querySelector('.cs-empty');
      const languages = this.querySelectorAll('.cs-choice button');
      languages.forEach((button, index) => {
        button.onclick = () => {
          select(languages, button);
          rows.forEach((row, i) => {
            row.firstElementChild.lang = index ? 'en' : 'ru';
            row.firstElementChild.textContent = settings[i][index ? 1 : 2];
          });
        };
      });
      function filter() {
        const found = filterRows(rows, normalize(input.value));
        count.textContent = matchCount(found);
        empty.hidden = found !== 0;
      }
      input.oninput = filter;
      empty.onclick = () => {
        input.value = '';
        filter();
        input.focus();
      };
      filter();
      this.stopPreview = previewSearch(this, input);
    }

    disconnectedCallback() {
      this.stopPreview?.();
    }
  });

  // Use Studio's detached preview values, never data from the visitor's session.
  const segments = [
    ['Модель', 'Nova Pro'],
    ['Ветка Git', 'feat/demo'],
    ['Контекст, %', '37.5%'],
    ['Стоимость', '$0.84'],
  ];
  customElements.define('status-studio', class extends HTMLElement {
    connectedCallback() {
      if (this.firstElementChild) return;
      this.innerHTML = `
        <output aria-label="Предпросмотр строки состояния" aria-atomic="true"></output>
        <div class="cs-segments" role="group" aria-label="Сегменты строки">
          ${segments.map(([label]) => `<button type="button" aria-pressed="true">${label}</button>`).join('')}
        </div>
        <div class="cs-toolbar">
          Разделитель
          <div class="cs-choice" role="group" aria-label="Разделитель">
            <button type="button" aria-label="Вертикальная черта" aria-pressed="true" value="|">|</button>
            <button type="button" aria-label="Косая черта" aria-pressed="false" value="/">/</button>
            <button type="button" aria-pressed="false" value="">Без</button>
          </div>
        </div>`;
      const output = this.querySelector('output');
      const toggles = this.querySelectorAll('.cs-segments button');
      const separators = this.querySelectorAll('.cs-choice button');
      let separator = separators[0].value;
      function render() {
        output.replaceChildren();
        toggles.forEach((button, i) => {
          if (button.getAttribute('aria-pressed') === 'false') return;
          const part = document.createElement('span');
          if (output.childElementCount) part.append(separator ? ` ${separator} ` : ' ');
          const value = document.createElement('b');
          value.className = `cs-part-${i}`;
          value.textContent = segments[i][1];
          part.append(value);
          output.append(part);
        });
        if (!output.childElementCount) output.textContent = 'Выбери сегмент';
      }
      toggles.forEach(button => {
        button.onclick = () => {
          button.setAttribute('aria-pressed', button.getAttribute('aria-pressed') !== 'true');
          render();
        };
      });
      separators.forEach(button => {
        button.onclick = () => {
          select(separators, button);
          separator = button.value;
          render();
        };
      });
      render();
    }
  });
})();
