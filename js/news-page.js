// Màn 2 · pages/visitor-air-quality-news.html — bản tin AQI, bảng ngưỡng, tooltip hover + focus,
// lọc theo khu vực / khoảng thời gian / mức AQI, đủ trạng thái Đang tải – Rỗng – Lỗi – Thành công.
const GreenLessonNewsPage = (() => {
  const api = window.GreenLessonAPI;
  const aqi = window.GreenLessonAqi;
  const ui = window.GreenLessonUI;
  const list = document.getElementById('news-list');
  const bands = document.getElementById('aqi-table');
  const count = document.getElementById('news-count');
  const areaSelect = document.getElementById('area-filter');
  const timeSelect = document.getElementById('time-filter');
  const levelBar = document.getElementById('level-filter');
  const resetBtn = document.getElementById('news-reset');
  const moreBox = document.getElementById('news-more');
  // Màn khách: khung ứng dụng do js/shell.js render, không guard đăng nhập.
  if (window.GLShell) window.GLShell.init({ role: 'guest' });
  if (!list || !api || !aqi || !ui) return null;

  const TIME_RANGES = { '24h': 24, '72h': 72, all: null };
  const PAGE_SIZE = 12;
  let rows = [];
  let level = 'all';
  let shown = PAGE_SIZE;

  function referenceTime() {
    return rows.reduce((max, row) => Math.max(max, new Date(row.time).getTime()), 0);
  }

  function renderBands() {
    if (!bands) return;
    bands.textContent = '';
    aqi.LEVELS.forEach((band) => {
      const card = document.createElement('article');
      card.className = 'threshold-card threshold-' + band.key;
      const head = document.createElement('p');
      head.className = 'threshold-range';
      head.textContent = aqi.rangeLabel(band);
      const label = document.createElement('p');
      label.className = 'threshold-label';
      label.textContent = band.label;
      const tip = document.createElement('p');
      tip.className = 'threshold-tip';
      tip.textContent = band.tip;
      const meter = document.createElement('span');
      meter.className = 'threshold-meter';
      meter.setAttribute('aria-hidden', 'true');
      card.append(head, label, tip, meter);
      bands.appendChild(card);
    });
    ui.busy(bands, false);
  }

  function visibleRows() {
    const hours = TIME_RANGES[timeSelect ? timeSelect.value : 'all'];
    const area = areaSelect ? areaSelect.value : 'all';
    const ref = referenceTime();
    return rows.filter((row) => {
      if (area !== 'all' && row.area !== area) return false;
      if (hours && ref - new Date(row.time).getTime() > hours * 3600 * 1000) return false;
      if (level !== 'all' && row.level.key !== level) return false;
      return true;
    });
  }

  function newsCard(row) {
    const card = ui.el('article', 'news-card sim-news');
    card.dataset.level = row.level.key;
    const top = ui.el('div', 'news-top');
    const ident = ui.el('div');
    ident.append(ui.el('h3', 'news-sensor', row.sensor), ui.el('p', 'news-location', row.location + ' · ' + row.area));
    const badge = ui.el('span', 'badge badge-' + row.level.key, row.level.label);
    badge.tabIndex = 0;
    badge.dataset.tip = aqi.tipFor(row.aqi);
    badge.setAttribute('aria-label', row.level.label + '. ' + aqi.tipFor(row.level.key));
    top.append(ident, badge);

    const value = ui.el('div', 'news-value');
    value.append(ui.el('strong', 'aqi-value', row.aqi === null ? '—' : String(row.aqi)), ui.el('span', 'aqi-unit', 'AQI'));

    const metrics = ui.el('div', 'news-metrics');
    if (row.pm25 !== null) metrics.append(ui.el('span', null, 'PM2.5 ' + row.pm25 + ' µg/m³'));
    if (row.cod !== null) metrics.append(ui.el('span', null, 'COD ' + row.cod + ' mg/L'));

    const footer = ui.el('div', 'news-time');
    footer.append(
      ui.el('span', null, 'Lúc ' + aqi.formatTime(row.time)),
      ui.el('a', 'news-link', 'Học cách đọc chỉ số này →'),
    );
    footer.querySelector('a').href = 'visitor-track-air-quality.html';
    card.append(top, value, metrics, footer);
    return card;
  }

  function renderMore(remaining) {
    if (!moreBox) return;
    moreBox.textContent = '';
    if (remaining <= 0) return;
    const btn = ui.el('button', 'btn btn-ghost');
    btn.type = 'button';
    btn.textContent = 'Xem thêm ' + Math.min(PAGE_SIZE, remaining) + ' bản tin';
    btn.addEventListener('click', () => {
      shown += PAGE_SIZE;
      render();
    });
    moreBox.appendChild(btn);
  }

  function render() {
    const items = visibleRows().slice().reverse();
    const span = timeSelect && timeSelect.value !== 'all' ? timeSelect.options[timeSelect.selectedIndex].text.toLowerCase() : 'toàn bộ thời gian';
    if (!items.length) {
      shown = 0;
      if (count) count.textContent = '0 bản tin trong ' + span;
      renderMore(0);
      if (window.GLPageState) window.GLPageState.show('empty');
      ui.empty(list, 'Không có bản tin khớp bộ lọc', 'Thử đổi khu vực, khoảng thời gian hoặc bỏ lọc mức AQI.', {
        actionLabel: 'Xóa bộ lọc',
        onAction: resetFilters,
      });
      return;
    }
    if (window.GLPageState) window.GLPageState.clear();
    const page = items.slice(0, shown);
    if (count) count.textContent = items.length + ' bản tin trong ' + span + ' · đang hiển thị ' + page.length;
    ui.clear(list);
    ui.busy(list, false);
    page.forEach((row) => list.appendChild(newsCard(row)));
    renderMore(items.length - page.length);
  }

  function resetFilters() {
    if (areaSelect) areaSelect.value = 'all';
    if (timeSelect) timeSelect.value = 'all';
    level = 'all';
    shown = PAGE_SIZE;
    if (levelBar) {
      Array.from(levelBar.querySelectorAll('.chip')).forEach((chip) => chip.setAttribute('aria-pressed', String(chip.dataset.level === 'all')));
    }
    render();
  }

  async function load() {
    if (window.GLPageState) window.GLPageState.show('loading');
    ui.loading(list, 6);
    if (bands) ui.loading(bands, aqi.LEVELS.length, 'row');
    try {
      rows = await api.getStationReadings({ order: 'asc' });
      renderBands();
      await fillAreas();
      render();
      if (visibleRows().length && window.GLPageState) window.GLPageState.flash('success');
    } catch (error) {
      if (window.GLPageState) window.GLPageState.show('error');
      ui.error(list, error && error.message ? error.message : 'Không đọc được dữ liệu cảm biến.', load);
      if (bands) bands.textContent = '';
    }
  }

  async function fillAreas() {
    if (!areaSelect) return;
    let areas = [];
    try {
      areas = await api.getAreas();
    } catch (error) {
      areas = Array.from(new Set(rows.map((row) => row.area))).sort();
    }
    areaSelect.textContent = '';
    const all = document.createElement('option');
    all.value = 'all';
    all.textContent = 'Khu vực: Tất cả';
    areaSelect.appendChild(all);
    areas.forEach((area) => {
      const option = document.createElement('option');
      option.value = area;
      option.textContent = 'Khu vực: ' + area;
      areaSelect.appendChild(option);
    });
  }

  function onFilterChange() {
    shown = PAGE_SIZE;
    render();
  }

  if (areaSelect) areaSelect.addEventListener('change', onFilterChange);
  if (timeSelect) timeSelect.addEventListener('change', onFilterChange);
  if (resetBtn) resetBtn.addEventListener('click', resetFilters);
  if (levelBar) {
    aqi.LEVELS.forEach((band) => {
      const chip = ui.el('button', 'chip', band.label);
      chip.type = 'button';
      chip.dataset.level = band.key;
      chip.setAttribute('aria-pressed', 'false');
      levelBar.appendChild(chip);
    });
    levelBar.addEventListener('click', (event) => {
      const chip = event.target.closest('.chip');
      if (!chip) return;
      level = chip.dataset.level;
      Array.from(levelBar.querySelectorAll('.chip')).forEach((item) => item.setAttribute('aria-pressed', String(item === chip)));
      onFilterChange();
    });
  }

  load();

  /* ----- bốn màn trạng thái của trang (xem docs/screen-list.md, mục trạng thái) ----- */
  var stateHost = document.querySelector('[data-state-host]');
  var stateBoxes = Array.prototype.slice.call(document.querySelectorAll('[data-page-state]'));
  var DEMO_PIN = ['loading', 'empty', 'error', 'success'].indexOf(new URLSearchParams(window.location.search).get('state')) >= 0
    ? new URLSearchParams(window.location.search).get('state') : '';


  var stateTimer;
  function showState(kind) {
    clearTimeout(stateTimer);
    const state = DEMO_PIN || kind;
    stateBoxes.forEach(function (box) {
      box.hidden = box.getAttribute('data-page-state') !== state;
    });
    if (stateHost) stateHost.hidden = Boolean(state) && state !== 'success';
  }

  window.GLPageState = {
    show: showState,
    clear: function () { showState(''); },
    flash: function (kind) {
      showState(kind);
      stateTimer = setTimeout(showState.bind(null, ''), 2500);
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

window.GreenLessonNewsPage = GreenLessonNewsPage;
