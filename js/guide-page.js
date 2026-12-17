// Màn 3 · pages/visitor-recycle-guide.html — tìm kiếm loại chất thải + accordion quy trình từng bước.
const GreenLessonGuidePage = (() => {
  const api = window.GreenLessonAPI;
  const ui = window.GreenLessonUI;
  const list = document.getElementById('guide-list');
  const search = document.getElementById('guide-search');
  const chips = document.getElementById('guide-chips');
  const count = document.getElementById('guide-count');
  // Màn khách: khung ứng dụng do js/shell.js render, không guard đăng nhập.
  if (window.GLShell) window.GLShell.init({ role: 'guest' });
  if (!list || !api || !ui) return null;

  let tips = [];
  let term = '';

  function matches(tip) {
    if (!term) return true;
    const needle = term.toLowerCase();
    const hay = [tip.wasteType, tip.summary, tip.feasibility, (tip.steps || []).map((step) => step.label + ' ' + step.detail).join(' ')]
      .join(' ')
      .toLowerCase();
    return hay.indexOf(needle) !== -1;
  }

  function tipCard(tip, index) {
    const card = ui.el('article', 'tip-card guide-card');
    const head = ui.el('div', 'tip-head');
    head.append(ui.el('h3', 'tip-title', tip.wasteType));
    const badge = ui.el('span', 'badge ' + (tip.feasibility === 'Cao' ? 'badge-tot' : tip.feasibility === 'Trung bình' ? 'badge-tb' : 'badge-kem'),
      'Khả thi: ' + tip.feasibility);
    head.appendChild(badge);

    card.append(head, ui.el('p', 'tip-summary', tip.summary));

    const panelId = 'guide-panel-' + tip.id;
    const button = ui.el('button', 'accordion-toggle', 'Quy trình ' + (tip.steps || []).length + ' bước');
    button.type = 'button';
    button.id = 'guide-toggle-' + tip.id;
    button.setAttribute('aria-expanded', 'false');
    button.setAttribute('aria-controls', panelId);
    const chevron = ui.el('span', 'accordion-icon', '＋');
    chevron.setAttribute('aria-hidden', 'true');
    button.appendChild(chevron);

    const panel = ui.el('div', 'accordion-panel');
    panel.id = panelId;
    panel.setAttribute('role', 'region');
    panel.setAttribute('aria-labelledby', button.id);
    panel.hidden = true;
    const steps = ui.el('ol', 'accordion-steps');
    (tip.steps || []).forEach((step, i) => {
      const li = ui.el('li', 'accordion-step');
      li.append(ui.el('span', 'accordion-num', String(i + 1)));
      const body = ui.el('div');
      body.append(ui.el('p', 'accordion-label', step.label));
      if (step.detail) body.appendChild(ui.el('p', 'accordion-detail', step.detail));
      li.appendChild(body);
      steps.appendChild(li);
    });
    if (tip.process) panel.appendChild(ui.el('p', 'tip-process', 'Tóm tắt: ' + tip.process));
    panel.appendChild(steps);

    button.addEventListener('click', () => {
      const open = button.getAttribute('aria-expanded') === 'true';
      button.setAttribute('aria-expanded', String(!open));
      panel.hidden = open;
      chevron.textContent = open ? '＋' : '－';
      card.classList.toggle('is-open', !open);
    });

    card.append(button, panel);
    card.dataset.index = String(index + 1);
    return card;
  }

  function render() {
    const items = tips.filter(matches);
    if (count) count.textContent = items.length + '/' + tips.length + ' loại chất thải đã duyệt';
    if (!items.length) {
      if (window.GLPageState && tips.length) window.GLPageState.show('empty');
      ui.empty(list, 'Không tìm thấy loại chất thải phù hợp', 'Thử từ khóa khác như "nhựa", "pin", "giấy" hoặc "thủy tinh".', {
        actionLabel: 'Xóa từ khóa',
        onAction() {
          if (search) search.value = '';
          term = '';
          render();
          if (search) search.focus();
        },
      });
      return;
    }
    if (window.GLPageState) window.GLPageState.clear();
    ui.clear(list);
    ui.busy(list, false);
    items.forEach((tip, index) => list.appendChild(tipCard(tip, index)));
  }

  async function load() {
    if (window.GLPageState) window.GLPageState.show('loading');
    ui.loading(list, 6);
    try {
      tips = await api.getTips();
      renderChips();
      render();
      if (tips.length && window.GLPageState) window.GLPageState.flash('success');
    } catch (error) {
      if (window.GLPageState) window.GLPageState.show('error');
      ui.error(list, error && error.message ? error.message : 'Không đọc được cẩm nang tái chế.', load);
    }
  }

  function renderChips() {
    if (!chips) return;
    chips.textContent = '';
    Array.from(new Set(tips.map((tip) => tip.wasteType.split(' ')[0]))).slice(0, 6).forEach((name) => {
      const chip = ui.el('button', 'chip', name);
      chip.type = 'button';
      chip.dataset.term = name;
      chip.setAttribute('aria-pressed', 'false');
      chips.appendChild(chip);
    });
  }

  if (search) {
    search.addEventListener('input', ui.debounce(() => {
      term = search.value.trim().toLowerCase();
      syncChips();
      render();
    }, 200));
    search.form && search.form.addEventListener('submit', (event) => event.preventDefault());
  }

  function syncChips() {
    if (!chips) return;
    Array.from(chips.querySelectorAll('.chip')).forEach((chip) => chip.setAttribute('aria-pressed', String(term === chip.dataset.term.toLowerCase())));
  }

  if (chips) {
    chips.addEventListener('click', (event) => {
      const chip = event.target.closest('.chip');
      if (!chip) return;
      const value = chip.dataset.term.toLowerCase();
      term = term === value ? '' : value;
      if (search) search.value = term;
      syncChips();
      render();
    });
  }

  load();

  /* ----- bốn màn trạng thái của trang (xem docs/screen-list.md, mục trạng thái) ----- */
  var stateHost = document.querySelector('[data-state-host]');
  var stateBoxes = Array.prototype.slice.call(document.querySelectorAll('[data-page-state]'));
  var DEMO_PIN = ['loading', 'empty', 'error', 'success'].indexOf(new URLSearchParams(window.location.search).get('state')) >= 0
    ? new URLSearchParams(window.location.search).get('state') : '';


  function showState(kind) {
    stateBoxes.forEach(function (box) {
      box.hidden = box.getAttribute('data-page-state') !== (DEMO_PIN || kind);
    });
    if (stateHost) stateHost.hidden = Boolean(kind);
  }

  window.GLPageState = {
    show: showState,
    clear: function () { showState(''); },
    flash: function (kind) {
      showState(kind);
      setTimeout(showState.bind(null, ''), 2500);
    },
  };

  stateBoxes.forEach(function (box) {
    var retry = box.querySelector('[data-state-retry]');
    if (retry) retry.addEventListener('click', function () { window.location.reload(); });
  });

  var demoState = new URLSearchParams(window.location.search).get('state');
  if (demoState && stateBoxes.some(function (b) { return b.getAttribute('data-page-state') === demoState; })) {
    showState(demoState);
  }

  return { reload: load };
})();

window.GreenLessonGuidePage = GreenLessonGuidePage;
