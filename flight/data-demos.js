(() => {
  const number = new Intl.NumberFormat('ru-RU', { useGrouping: 'always' });

  customElements.define('ledger-demo', class extends HTMLElement {
    connectedCallback() {
      if (this.firstElementChild) return;
      const items = [
        ['Эспрессо', 120, 8],
        ['Латте', 210, 12],
        ['Какао', 180, 5]
      ];
      this.innerHTML = `
        <div class="ledger-head">Учебные данные<button type="button">Сбросить</button></div>
        <table aria-label="Продажи напитков в рублях">
          <thead><tr><th>Напиток</th><th>Цена</th><th>Шт.</th><th>Сумма</th></tr></thead>
          <tbody>${items.map(([name, price, count]) => `
            <tr><th scope="row">${name}</th><td>${price}</td>
              <td><input type="number" inputmode="numeric" min="0" max="999" required
                aria-label="${name}, количество" value="${count}"></td><td></td></tr>`).join('')}
          </tbody>
          <tfoot><tr><th scope="row" colspan="2">Итого</th><td></td><td aria-live="polite" aria-atomic="true"></td></tr></tfoot>
        </table>
        <div class="ledger-help">Количество: от 0 до 999 шт.</div>`;

      const rows = this.querySelector('tbody').rows;
      const inputs = this.querySelectorAll('input');
      const totals = this.querySelector('tfoot tr').cells;
      const update = () => {
        let count = 0;
        let sum = 0;
        inputs.forEach((input, index) => {
          const units = input.validity.valid ? input.valueAsNumber : NaN;
          const amount = units * items[index][1];
          rows[index].cells[3].textContent = Number.isNaN(amount) ? '—' : number.format(amount);
          count += units;
          sum += amount;
        });
        totals[1].textContent = Number.isNaN(count) ? '—' : number.format(count);
        totals[2].textContent = Number.isNaN(sum) ? '—' : `${number.format(sum)} ₽`;
      };
      this.addEventListener('input', update);
      this.querySelector('button').onclick = () => {
        inputs.forEach(input => { input.value = input.defaultValue; });
        update();
      };
      update();
    }
  });

  customElements.define('lens-demo', class extends HTMLElement {
    connectedCallback() {
      if (this.firstElementChild) return;
      const events = [
        ['grep', 'Поиск', 1294, 'Агент ищет совпадения в prices.ts.'],
        ['read', 'Чтение', 240, 'Агент читает файл prices.ts.'],
        ['grep', 'Повтор', 1294, 'Тот же запрос и ответ, что на шаге 1.']
      ];
      this.innerHTML = `
        <div class="lens-head"><strong>prices.ts</strong><span>Выбери шаг</span></div>
        <div class="lens-track" role="group" aria-label="Действия агента">
          ${events.map(([tool, title], index) => `
            <button type="button"><span>${index + 1}</span><b>${tool}</b>${title}</button>`).join('')}
        </div>
        <div class="lens-detail" role="status" aria-atomic="true"></div>
        <div class="lens-volume" aria-hidden="true">
          ${events.map(([, , bytes]) => `<span style="flex:${bytes}"></span>`).join('')}
        </div>
        <div class="lens-summary"><span>Всего ${number.format(events.reduce((sum, event) => sum + event[2], 0))} Б</span><strong>1 повтор · ${number.format(events[2][2])} Б</strong></div>
        <div class="lens-footer"><span>observe · свёрнуто 0 Б</span><button type="button"></button></div>`;

      const steps = this.querySelectorAll('.lens-track button');
      const bars = this.querySelectorAll('.lens-volume span');
      const detail = this.querySelector('.lens-detail');
      const next = this.querySelector('.lens-footer button');
      const select = index => {
        steps.forEach((button, i) => {
          button.setAttribute('aria-pressed', String(i === index));
          bars[i].classList.toggle('lens-active', i === index);
        });
        const [, , bytes, description] = events[index];
        detail.textContent = `${description} Ответ: ${number.format(bytes)} Б.`;
        next.textContent = index === events.length - 1 ? 'Сначала' : 'Далее';
        next.onclick = () => select((index + 1) % events.length);
      };
      steps.forEach((step, index) => { step.onclick = () => select(index); });
      select(0);
    }
  });
})();
