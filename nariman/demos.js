(() => {
  'use strict';

  const dialog = document.querySelector('dialog#demo');
  const body = dialog.querySelector('.demo-body');
  const tools = [
    {key: 'audit', name: 'Сверка', render: audit},
    {key: 'xlsx', name: 'Excel', render: workbook},
    {key: 'assistant', name: 'Бот', render: assistant}
  ];
  body.innerHTML = `
    <div class="demo-head">
      <span>Учебные данные</span>
      <div class="demo-tools" role="group" aria-label="Выбрать пример">
        ${tools.map(({key, name}) => `<button type="button" value="${key}" aria-controls="demo-panel">${name}</button>`).join('')}
      </div>
    </div>
    <div id="demo-panel"></div>`;
  const panel = body.querySelector('#demo-panel');
  const buttons = body.querySelectorAll('.demo-tools button');
  for (const button of buttons) {
    button.onclick = () => {
      if (button.getAttribute('aria-pressed') !== 'true') window.showDemo(button.value);
    };
  }

  window.showDemo = kind => {
    const tool = tools.find(({key}) => key === kind);
    if (!tool) return;
    for (const button of buttons) button.setAttribute('aria-pressed', String(button.value === kind));
    tool.render();
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
  };

  function audit() {
    const checks = [
      {name: 'Сосны', mail: ['Нет ценника на фильтр-кофе'], sheet: ['Нет ценника на фильтр-кофе']},
      {name: 'У пруда', mail: ['Скол на чашке', 'На пачке зерна нет даты вскрытия'], sheet: ['Скол на чашке']},
      {name: 'Берёзки', mail: [], sheet: []}
    ];
    panel.innerHTML = `
      <h2>Проверки кафе</h2>
      <p>Сравните число замечаний. Выберите кафе, где одно из них не попало в таблицу.</p>
      <div class="demo-ledger" role="group" aria-label="Замечания за неделю">
        <div class="demo-line demo-columns" aria-hidden="true"><span>Кафе</span><span>Письмо</span><span>Таблица</span></div>
        ${checks.map(({name}) => `<button class="demo-line" type="button" aria-pressed="false"><span>${name}</span><span></span><span></span></button>`).join('')}
        <div class="demo-line demo-total" role="group"><span>Всего</span><span></span><span></span></div>
      </div>
      <p class="demo-note" role="status"></p>
      <button class="demo-action" type="button" hidden>Обновить сводку</button>`;
    const rows = panel.querySelectorAll('button.demo-line');
    const total = panel.querySelector('.demo-total');
    const note = panel.querySelector('.demo-note');
    const action = panel.querySelector('.demo-action');

    function updateTotals() {
      let letters = 0, entries = 0;
      checks.forEach(({name, mail, sheet}, i) => {
        letters += mail.length;
        entries += sheet.length;
        rows[i].children[1].textContent = mail.length;
        rows[i].children[2].textContent = sheet.length;
        rows[i].setAttribute('aria-label', `${name}. В письме: ${mail.length}, в таблице: ${sheet.length}`);
      });
      total.setAttribute('aria-label', `Всего в письмах: ${letters}, в таблице: ${entries}`);
      total.children[1].textContent = letters;
      total.children[2].textContent = entries;
    }
    updateTotals();
    rows.forEach((row, i) => {
      row.onclick = () => {
        for (const item of rows) item.setAttribute('aria-pressed', String(item === row));
        const {name, mail, sheet} = checks[i];
        const missing = mail.find(issue => !sheet.includes(issue));
        action.hidden = !missing;
        if (!missing) {
          note.textContent = `«${name}»: всё совпадает. Где в письме больше замечаний?`;
          return;
        }
        note.textContent = `«${name}». В таблице нет замечания: «${missing}».`;
        action.onclick = () => {
          sheet.push(missing);
          updateTotals();
          panel.querySelector('p').textContent = 'Сводка за неделю учитывает все замечания из писем.';
          for (const item of rows) item.disabled = true;
          note.textContent = `Сводка обновлена. «${name}»: добавлено замечание «${missing}».`;
          action.textContent = 'Сверить заново';
          action.onclick = () => {
            audit();
            panel.querySelector('button').focus();
          };
        };
      };
    });
  }

  // Keep the manual copy field inside the modal: the rest of the document is inert.
  function copyControl(label) {
    panel.insertAdjacentHTML('beforeend', `
      <div class="demo-copy">
        <button class="demo-action" type="button">${label}</button>
        <p role="status"></p>
        <textarea readonly hidden aria-label="Текст для копирования вручную"></textarea>
      </div>`);
    const area = panel.querySelector('.demo-copy');
    const button = area.querySelector('button');
    const status = area.querySelector('p');
    const field = area.querySelector('textarea');
    let content;
    button.onclick = async () => {
      if (button.getAttribute('aria-busy') === 'true') return;
      const current = content;
      button.setAttribute('aria-busy', 'true');
      field.hidden = true;
      status.textContent = 'Копирование…';
      const active = () => dialog.open && button.isConnected && current === content;
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(current.text);
        } else {
          selectText(current.text);
          if (!document.execCommand('copy')) throw new Error('copy');
          field.hidden = true;
          button.focus();
        }
        if (active()) status.textContent = current.success;
      } catch {
        if (!active()) return;
        status.textContent = 'Скопируйте выделенный текст вручную.';
        selectText(current.text);
      } finally {
        button.removeAttribute('aria-busy');
      }
    };
    function selectText(text) {
      field.value = text;
      field.hidden = false;
      field.focus();
      field.select();
    }
    return (text, success) => {
      content = {text, success};
      area.hidden = !text;
      status.textContent = '';
      field.hidden = true;
    };
  }

  function workbook() {
    const stores = [
      ['Сосны', 38200, 40000],
      ['У пруда', 47650, 45000],
      ['Берёзки', 32480, 35000]
    ];
    const normalize = value => value.trim().toLowerCase().replaceAll('ё', 'е');
    panel.innerHTML = `
      <h2>Строка для Excel</h2>
      <label class="demo-field">Название магазина или его часть
        <input type="search" placeholder="Например, бер" autocomplete="off" spellcheck="false">
      </label>
      <div class="demo-ledger" role="group" aria-label="Выберите магазин. Суммы в рублях за день">
        <div class="demo-line demo-columns" aria-hidden="true"><span>Магазин</span><span>Выручка, ₽</span><span>План, ₽</span></div>
        ${stores.map(([name, sales, plan], i) => `
          <label class="demo-line">
            <span><input type="radio" name="demo-store" value="${i}" aria-label="${name}. Выручка ${sales} рублей, план ${plan} рублей">${name}</span>
            <span>${sales.toLocaleString('ru-RU')}</span><span>${plan.toLocaleString('ru-RU')}</span>
          </label>`).join('')}
      </div>
      <p class="demo-note" role="status"></p>`;
    const search = panel.querySelector('[type=search]');
    const rows = panel.querySelectorAll('label.demo-line');
    const note = panel.querySelector('.demo-note');
    const setCopy = copyControl('Скопировать строку');
    function selectStore(radio) {
      if (!radio) {
        setCopy('');
        return;
      }
      radio.checked = true;
      const store = stores[radio.value];
      setCopy(store.join('\t'), `«${store[0]}»: скопировано для вставки в три ячейки.`);
    }
    for (const row of rows) row.onchange = event => selectStore(event.target);
    search.oninput = () => {
      const query = normalize(search.value);
      let first, selected, count = 0;
      rows.forEach((row, i) => {
        row.hidden = !normalize(stores[i][0]).includes(query);
        const radio = row.querySelector('input');
        radio.disabled = row.hidden;
        if (!row.hidden) {
          count++;
          if (!first) first = radio;
          if (radio.checked) selected = radio;
        }
      });
      note.textContent = count ? `Найдено: ${count}. В Excel строка займёт три ячейки.` : 'Нет совпадений. Попробуйте «сос» или очистите поиск.';
      selectStore(selected || first);
    };
    search.oninput();
  }

  function assistant() {
    const topics = [
      {name: 'Инвентарь', message: 'В утренний пик не хватает второго питчера. Можно заказать?',
        team: 'снабжения', prompt: 'Уточни объём питчера и остатки в соседних кафе. Не обещай поставку.'},
      {name: 'Обучение', message: 'У новичков быстро оседает пенка на капучино. Как помочь?',
        team: 'обучения', prompt: 'Предложи короткое упражнение с наставником и способ проверить стойкость пены.'},
      {name: 'Техника', message: 'Кофемолка снова останавливается посреди порции. Что делать?',
        team: 'сервиса', prompt: 'Запроси модель и код ошибки для мастера. Не давай инструкций по ремонту.'}
    ];
    panel.innerHTML = `
      <h2>Запрос от команды</h2>
      <p>Учебный бот собирает задачу по шаблону. Без отправки и вызова ИИ.</p>
      <div class="demo-fields">
        <label class="demo-field">Тема обращения
          <select>${topics.map(({name}) => `<option>${name}</option>`).join('')}</select>
        </label>
        <label class="demo-field">Приоритет
          <select><option>Плановый</option><option>Срочный</option></select>
        </label>
      </div>
      <div class="demo-draft" aria-live="polite" aria-atomic="true">
        <blockquote></blockquote>
        <strong></strong>
        <p></p>
      </div>`;
    const [theme, priority] = panel.querySelectorAll('select');
    const draft = panel.querySelector('.demo-draft');
    const setCopy = copyControl('Скопировать задачу');
    function compose() {
      const topic = topics[theme.selectedIndex];
      const request = `Команда кафе «У пруда»: «${topic.message}»`;
      const format = priority.selectedIndex === 1
        ? 'Сначала назови одно действие для текущей смены. Ответь в двух фразах.'
        : 'Составь план из трёх шагов к следующей смене.';
      const prompt = `Подготовь ответ от группы ${topic.team}. ${format} ${topic.prompt}`;
      draft.querySelector('blockquote').textContent = request;
      draft.querySelector('strong').textContent = `Задача для ИИ: ${priority.selectedIndex === 1 ? 'на эту смену' : 'к следующей смене'}`;
      draft.querySelector('p').textContent = prompt;
      setCopy(`${topic.name}. Приоритет: ${priority.value.toLowerCase()}.\n${request}\n${prompt}`, 'Задача скопирована.');
    }
    theme.onchange = priority.onchange = compose;
    compose();
  }
})();
