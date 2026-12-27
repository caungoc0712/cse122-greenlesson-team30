// Màn 6 · pages/student-sensor-dashboard.html — KPI, biểu đồ Canvas có dải ngưỡng + tooltip,
// lọc trạm/khoảng thời gian, bảng số liệu và form thêm–sửa số liệu có kiểm tra dữ liệu.
const GreenLessonSensorDashboard = (() => {
  const api = window.GreenLessonAPI;
  const aqi = window.GreenLessonAqi;
  const ui = window.GreenLessonUI;
  const access = window.GreenLessonAccess;
  // Màn này cả ba vai trò đã đăng nhập đều xem được, nên init bằng vai trò thật của người xem
  // để sidebar và menu tài khoản hiện đúng khu của họ. require: false vì trang tự lo bước dưới.
  const HERE = 'student-sensor-dashboard.html';
  const session = window.GLShell ? window.GLShell.user() : null;
  if (!session) {
    location.href = (window.GLShell ? window.GLShell.root : '../') + 'pages/login.html?next=' + encodeURIComponent(HERE);
    return null;
  }
  if (window.GLShell) window.GLShell.init({ require: false, role: session.role, active: HERE });
  const user = access ? access.require({ roles: ['student', 'teacher', 'admin'], returnTo: HERE }) : session;
  if (!user) return null;
  // Nhập và sửa số liệu cảm biến là việc của người quản lý trạm, không phải việc của người học.
  const canEdit = user.role === 'teacher' || user.role === 'admin';

  const params = new URLSearchParams(location.search);
  const stationSelect = document.getElementById('station-filter');
  const fromInput = document.getElementById('from-filter');
  const toInput = document.getElementById('to-filter');
  const quickBar = document.getElementById('quick-range');
  const kpiBox = document.getElementById('sensor-kpi');
  const chartBox = document.getElementById('chart-wrap');
  const canvas = document.getElementById('aqi-chart');
  const tip = document.getElementById('chart-tooltip');
  const legend = document.getElementById('chart-legend');
  const tableBox = document.getElementById('readings-table');
  const form = document.getElementById('reading-form');
  const formTitle = document.getElementById('form-title');
  const formMessage = document.getElementById('form-message');
  const stationField = document.getElementById('f-sensorId');
  const timeField = document.getElementById('f-time');
  const aqiField = document.getElementById('f-aqi');
  const pmField = document.getElementById('f-pm25');
  const codField = document.getElementById('f-cod');
  const submitBtn = document.getElementById('reading-submit');
  const cancelBtn = document.getElementById('reading-cancel');

  let stations = [];
  let readings = [];
  let chart = null;
  let editing = null;
  let activeQuick = '72h';

  function syncQuickChips() {
    if (!quickBar) return;
    Array.from(quickBar.querySelectorAll('.chip')).forEach((chip) => {
      chip.setAttribute('aria-pressed', String(chip.dataset.range === activeQuick));
    });
  }

  function isoDay(date) {
    return date.toISOString().slice(0, 10);
  }

  // ISO -> giá trị cho <input type="datetime-local"> theo giờ máy người dùng (tránh trôi 7h khi sửa).
  function toLocalInput(stamp) {
    const date = new Date(stamp);
    if (Number.isNaN(date.getTime())) return String(stamp || '').slice(0, 16);
    const pad = (n) => String(n).padStart(2, '0');
    return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate()) +
      'T' + pad(date.getHours()) + ':' + pad(date.getMinutes());
  }

  function reference() {
    return readings.length ? new Date(readings[readings.length - 1].time).getTime() : Date.now();
  }

  function filtered() {
    const stationId = stationSelect ? stationSelect.value : 'all';
    const from = fromInput && fromInput.value ? new Date(fromInput.value + 'T00:00:00+07:00').getTime() : null;
    const to = toInput && toInput.value ? new Date(toInput.value + 'T23:59:59+07:00').getTime() : null;
    return readings.filter((row) => {
      if (stationId !== 'all' && row.sensorId !== stationId) return false;
      const stamp = new Date(row.time).getTime();
      if (from && stamp < from) return false;
      if (to && stamp > to) return false;
      return true;
    });
  }

  // Điểm đo vừa lưu có nằm trong bộ lọc đang hiển thị không? (để tự mở rộng khoảng khi cần)
  function visibleNow(stamp, sensorId) {
    const t = new Date(stamp).getTime();
    const from = fromInput && fromInput.value ? new Date(fromInput.value + 'T00:00:00+07:00').getTime() : null;
    const to = toInput && toInput.value ? new Date(toInput.value + 'T23:59:59+07:00').getTime() : null;
    if (from && t < from) return false;
    if (to && t > to) return false;
    return !stationSelect || stationSelect.value === 'all' || stationSelect.value === sensorId;
  }

  async function fetchReadings() {
    readings = await api.getStationReadings({ order: 'asc' });
  }

  function renderLegend() {
    if (!legend) return;
    legend.textContent = '';
    aqi.LEVELS.forEach((band) => {
      const item = ui.el('li', 'legend-item legend-' + band.key);
      const swatch = ui.el('span', 'legend-swatch');
      swatch.setAttribute('aria-hidden', 'true');
      item.append(swatch, ui.el('span', 'legend-label', band.label + ' ' + aqi.rangeLabel(band)));
      legend.appendChild(item);
    });
  }

  function renderKpi(rows) {
    ui.clear(kpiBox);
    ui.busy(kpiBox, false);
    if (!rows.length) {
      kpiBox.appendChild(kpiCard('—', 'Chưa có số liệu', canEdit ? 'Chọn trạm khác hoặc thêm số liệu mới.' : 'Chọn trạm khác, hoặc nhờ giảng viên nhập điểm đo.'));
      return;
    }
    const latest = rows[rows.length - 1];
    const avg = (key) => {
      const vals = rows.map((row) => row[key]).filter((value) => Number.isFinite(value));
      return vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : null;
    };
    const measured = rows.filter((row) => Number.isFinite(row.aqi));
    const warnings = measured.filter((row) => row.aqi >= aqi.WARN_FROM).length;
    const peak = measured.reduce((best, row) => (!best || row.aqi > best.aqi ? row : best), null);
    kpiBox.append(
      kpiCard(latest.aqi === null ? '—' : String(latest.aqi), 'AQI gần nhất', aqi.formatTime(latest.time) + ' · ' + latest.level.label, 'level-' + latest.level.key),
      kpiCard(avg('pm25') === null ? '—' : avg('pm25') + ' µg/m³', 'PM2.5 trung bình', rows.length + ' điểm đo trong bộ lọc'),
      kpiCard(avg('cod') === null ? '—' : avg('cod') + ' mg/L', 'COD trung bình', 'Ngưỡng tham khảo 30 mg/L'),
      kpiCard(peak ? String(warnings) : '—', 'Điểm đo có AQI từ ' + aqi.WARN_FROM, peak ? 'Đỉnh ' + peak.aqi + ' lúc ' + aqi.formatTime(peak.time) : 'Chưa có số liệu AQI', warnings ? 'warn' : 'ok'),
    );
  }

  function kpiCard(value, label, note, tone) {
    const card = ui.el('article', 'kpi-card kpi-sm' + (tone ? ' kpi-' + tone : ''));
    card.append(ui.el('p', 'kpi-value', value), ui.el('p', 'kpi-label', label));
    if (note) card.append(ui.el('p', 'kpi-note', note));
    return card;
  }

  function renderChart(rows) {
    if (!chart) chart = window.GreenLessonChart.create({ canvas: canvas, tooltip: tip });
    if (!chart) return;
    chart.setData(rows.map((row) => ({ time: row.time, aqi: row.aqi, pm25: row.pm25 })));
  }

  function renderTable(rows) {
    ui.clear(tableBox);
    ui.busy(tableBox, false);
    if (!rows.length) {
      ui.empty(tableBox, 'Trạm chưa có số liệu trong khoảng này', canEdit
        ? 'Chọn khoảng thời gian khác hoặc bấm "Thêm số liệu" để nhập dữ liệu cho trạm.'
        : 'Chọn khoảng thời gian khác. Khi trạm thiếu số liệu, hãy báo giảng viên phụ trách nhập điểm đo.', {
        actionLabel: 'Xem toàn bộ thời gian',
        onAction: () => applyQuick('all'),
      });
      return;
    }
    const wrap = ui.el('div', 'table-scroll');
    const table = ui.el('table', 'data-table readings-table');
    const head = ui.el('tr');
    const cols = ['Thời gian', 'Trạm', 'AQI', 'PM2.5', 'COD', 'Phân hạng'];
    if (canEdit) cols.push('Thao tác');
    cols.forEach((label) => head.appendChild(ui.el('th', null, label)));
    const thead = ui.el('thead');
    thead.appendChild(head);
    const body = ui.el('tbody');
    rows
      .slice()
      .reverse()
      .slice(0, 40)
      .forEach((row) => {
        const tr = ui.el('tr');
        tr.append(
          ui.el('td', null, aqi.formatTime(row.time)),
          ui.el('td', null, row.sensor),
          ui.el('td', 'num', row.aqi === null ? '—' : String(row.aqi)),
          ui.el('td', 'num', row.pm25 === null ? '—' : row.pm25 + ' µg/m³'),
          ui.el('td', 'num', row.cod === null ? '—' : row.cod + ' mg/L'),
        );
        const cell = ui.el('td');
        const badge = ui.el('span', 'badge badge-' + row.level.key, row.level.label);
        badge.tabIndex = 0;
        badge.dataset.tip = aqi.tipFor(row.level.key);
        cell.appendChild(badge);
        tr.appendChild(cell);
        if (canEdit) {
          const action = ui.el('td');
          const edit = ui.el('button', 'btn btn-ghost btn-sm', 'Sửa');
          edit.type = 'button';
          edit.addEventListener('click', () => startEdit(row));
          action.appendChild(edit);
          tr.appendChild(action);
        }
        body.appendChild(tr);
      });
    table.append(thead, body);
    wrap.appendChild(table);
    tableBox.appendChild(wrap);
    if (rows.length > 40) tableBox.appendChild(ui.el('p', 'table-note', 'Đang hiển thị 40 điểm đo gần nhất / ' + rows.length + ' điểm khớp bộ lọc.'));
  }

  function render() {
    const rows = filtered();
    const station = stations.find((item) => item.id === (stationSelect ? stationSelect.value : ''));
    if (window.GLPageState) {
      if (!rows.length) {
        const message = document.querySelector('[data-page-state="empty"] .state-text');
        if (message) {
          message.textContent = station && !station.count
            ? 'Trạm ' + station.name + ' chưa có số liệu. Chọn trạm khác để xem biểu đồ.'
            : 'Chọn “Toàn bộ” để xem các điểm đo ngoài khoảng thời gian đã lọc.';
        }
        window.GLPageState.show('empty');
      } else {
        window.GLPageState.clear();
      }
    }
    renderKpi(rows);
    renderChart(rows);
    renderTable(rows);
    syncQuickChips();
    const note = document.getElementById('station-note');
    if (note) {
      note.textContent = station
        ? station.name + ' · ' + station.location + ' · ' + station.area + ' · tham số: ' + station.params.join(', ') +
          ' · trạng thái: ' + station.status + ' · ' + station.count + ' điểm đo'
        : 'Đang gộp số liệu của ' + stations.length + ' trạm. Chọn một trạm để vẽ chuỗi theo thời gian.';
    }
    if (stationSelect) syncUrl();
  }

  function syncUrl() {
    const url = new URL(location.href);
    if (stationSelect && stationSelect.value !== 'all') url.searchParams.set('station', stationSelect.value);
    else url.searchParams.delete('station');
    history.replaceState(null, '', url.pathname + url.search);
  }

  async function fillStations() {
    stations = await api.getStations();
    if (!stationSelect) return;
    stationSelect.textContent = '';
    const all = document.createElement('option');
    all.value = 'all';
    all.textContent = 'Tất cả trạm';
    stationSelect.appendChild(all);
    stations.forEach((station) => {
      const option = document.createElement('option');
      option.value = station.id;
      option.textContent = station.name + ' (' + station.count + ' điểm đo)';
      stationSelect.appendChild(option);
    });
    const wanted = params.get('station');
    if (wanted && stations.some((station) => station.id === wanted)) stationSelect.value = wanted;
    if (form) {
      const pick = form.querySelector('select#f-sensorId');
      if (pick) {
        pick.textContent = '';
        pick.appendChild(new Option('Chọn trạm', ''));
        stations.filter((station) => station.status === 'Hoạt động').forEach((station) => pick.appendChild(new Option(station.name, station.id)));
      }
    }
  }

  function applyQuick(range) {
    const end = new Date(reference());
    if (toInput) toInput.value = range === 'all' ? '' : isoDay(end);
    if (fromInput) {
      if (range === 'all') fromInput.value = '';
      else {
        const hours = range === '24h' ? 24 : 72;
        fromInput.value = isoDay(new Date(end.getTime() - hours * 3600 * 1000));
      }
    }
    activeQuick = range;
    syncQuickChips();
    render();
  }

  function startEdit(row) {
    editing = row.id;
    if (formTitle) formTitle.textContent = 'Sửa số liệu ' + row.sensor + ' · ' + aqi.formatTime(row.time);
    if (stationField) stationField.value = row.sensorId;
    if (timeField) timeField.value = toLocalInput(row.time);
    if (aqiField) aqiField.value = row.aqi === null ? '' : String(row.aqi);
    if (pmField) pmField.value = row.pm25 === null ? '' : String(row.pm25);
    if (codField) codField.value = row.cod === null ? '' : String(row.cod);
    if (submitBtn) submitBtn.textContent = 'Lưu thay đổi';
    if (cancelBtn) cancelBtn.hidden = false;
    ui.message(formMessage, 'success', 'Đang chỉnh sửa điểm đo. Sửa xong bấm "Lưu thay đổi".');
    if (aqiField) aqiField.focus();
  }

  function endEdit() {
    editing = null;
    if (formTitle) formTitle.textContent = 'Thêm số liệu thủ công';
    if (form) form.reset();
    if (submitBtn) submitBtn.textContent = 'Thêm số liệu';
    if (cancelBtn) cancelBtn.hidden = true;
    if (stationField && stationSelect && stationSelect.value !== 'all') stationField.value = stationSelect.value;
  }

  function showErrors(errors) {
    [[stationField, 'sensorId'], [timeField, 'time'], [aqiField, 'aqi'], [pmField, 'pm25'], [codField, 'cod']].forEach(([input, key]) => {
      if (input) ui.setFieldError(input, errors[key] || '');
    });
  }

  async function onSubmit(event) {
    event.preventDefault();
    if (!form) return;
    ui.resetForm(form);
    ui.message(formMessage, '', '');
    const payload = {
      sensorId: stationField ? stationField.value : '',
      time: timeField ? timeField.value : '',
      aqi: aqiField ? aqiField.value : '',
      pm25: pmField ? pmField.value : '',
      cod: codField ? codField.value : '',
      createdBy: user.id,
    };
    const check = api.validateReading(payload);
    if (!check.ok) {
      showErrors(check.errors);
      ui.message(formMessage, 'error', 'Kiểm tra lại dữ liệu: AQI 0–500, PM2.5 và COD không âm, thời gian bắt buộc.');
      const first = Object.keys(check.errors)[0];
      const focusMap = { sensorId: stationField, time: timeField, aqi: aqiField, pm25: pmField, cod: codField };
      if (focusMap[first]) focusMap[first].focus();
      return;
    }
    submitBtn.disabled = true;
    submitBtn.setAttribute('aria-busy', 'true');
    try {
      await fetchReadings();
      let saved;
      if (editing) {
        saved = { id: editing, sensorId: payload.sensorId, time: new Date(payload.time).toISOString() };
        await api.updateReading(editing, { aqi: Number(payload.aqi), pm25: Number(payload.pm25 || 0), cod: Number(payload.cod || 0), time: new Date(payload.time).toISOString() });
        ui.message(formMessage, 'success', 'Đã cập nhật điểm đo lúc ' + aqi.formatTime(payload.time) + '.');
      } else {
        saved = await api.createStationReading(payload);
        ui.message(formMessage, 'success', 'Đã thêm số liệu AQI ' + saved.aqi + ' cho ' + saved.sensor + ' lúc ' + aqi.formatTime(saved.time) + '.');
      }
      const keepStation = stationSelect ? stationSelect.value : 'all';
      endEdit();
      await fetchReadings();
      await fillStations();
      if (stationSelect) stationSelect.value = keepStation;
      if (visibleNow(saved.time, saved.sensorId)) render();
      else applyQuick('all');
      if (window.GLPageState) window.GLPageState.flash('success');
    } catch (error) {
      ui.message(formMessage, 'error', error && error.message ? error.message : 'Không lưu được số liệu.');
    } finally {
      submitBtn.disabled = false;
      submitBtn.removeAttribute('aria-busy');
    }
  }

  async function load() {
    if (window.GLPageState) window.GLPageState.show('loading');
    ui.loading(kpiBox, 4);
    ui.loading(tableBox, 4, 'row');
    if (chartBox) ui.busy(chartBox, true);
    try {
      await fillStations();
      await fetchReadings();
      renderLegend();
      applyDefaults();
      render();
      if (filtered().length && window.GLPageState) window.GLPageState.flash('success');
      if (chartBox) ui.busy(chartBox, false);
    } catch (error) {
      if (window.GLPageState) window.GLPageState.show('error');
      const message = error && error.message ? error.message : 'Không đọc được số liệu cảm biến.';
      ui.error(tableBox, message, load);
      ui.clear(kpiBox);
      ui.error(kpiBox, message, load);
      if (chart) chart.setData([]);
    }
  }

  function applyDefaults() {
    const end = new Date(reference());
    if (toInput && !toInput.value) toInput.value = isoDay(end);
    if (fromInput && !fromInput.value) fromInput.value = isoDay(new Date(end.getTime() - 72 * 3600 * 1000));
    activeQuick = '72h';
    syncQuickChips();
    if (stationField && stationSelect && stationSelect.value !== 'all') stationField.value = stationSelect.value;
  }

  if (stationSelect) stationSelect.addEventListener('change', render);
  if (fromInput) fromInput.addEventListener('change', () => {
    activeQuick = null;
    render();
  });
  if (toInput) toInput.addEventListener('change', () => {
    activeQuick = null;
    render();
  });
  if (quickBar) {
    quickBar.addEventListener('click', (event) => {
      const chip = event.target.closest('.chip');
      if (chip) applyQuick(chip.dataset.range);
    });
  }
  if (form) form.addEventListener('submit', onSubmit);
  if (cancelBtn) cancelBtn.addEventListener('click', () => {
    endEdit();
    ui.message(formMessage, '', '');
  });

  // Khối nhập liệu để hidden trong HTML, chỉ mở cho vai trò có quyền ghi để người xem không thấy form rồi mất.
  const writeCard = document.getElementById('them-so-lieu');
  const lockNote = document.getElementById('reading-locked');
  if (writeCard) writeCard.hidden = !canEdit;
  if (lockNote) lockNote.hidden = canEdit;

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

window.GreenLessonSensorDashboard = GreenLessonSensorDashboard;
