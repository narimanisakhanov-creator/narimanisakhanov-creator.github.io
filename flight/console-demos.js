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

  customElements.define('settings-search', class extends HTMLElement {
    connectedCallback() {
      if (this.firstElementChild) return;
      this.innerHTML = `
        <div class="cs-toolbar">
          <span role="status"></span>
          <div class="cs-choice" role="group" aria-label="Язык названий">
            <button type="button" aria-pressed="true">Русский</button>
            <button type="button" aria-pressed="false">Оригинал</button>
          </div>
        </div>
        <input type="search" placeholder="Поиск: тема или theme" aria-label="Поиск на русском и английском" autocomplete="off" spellcheck="false">
        <ul>${settings.map(([key, , ru]) => `<li><span>${ru}</span><code>${key}</code></li>`).join('')}</ul>
        <button type="button" class="cs-empty" hidden>Нет совпадений. Очистить поиск</button>`;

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
        const query = normalize(input.value);
        let found = 0;
        rows.forEach((row, i) => {
          row.hidden = !terms[i].includes(query);
          if (!row.hidden) found++;
        });
        count.textContent = `Найдено: ${found} из ${rows.length}`;
        empty.hidden = found !== 0;
      }
      input.oninput = filter;
      empty.onclick = () => {
        input.value = '';
        filter();
        input.focus();
      };
      filter();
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
