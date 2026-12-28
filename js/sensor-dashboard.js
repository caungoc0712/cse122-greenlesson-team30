// Màn 6 · pages/student-sensor-dashboard.html — KPI, biểu đồ Canvas có dải ngưỡng + tooltip,
// lọc trạm/khoảng thời gian, bảng số liệu, form thêm–sửa số liệu cho giảng viên, và nghiệp vụ ghi
// của sinh viên: gửi điểm đo tự đo (bảng readingRequests) cho giảng viên duyệt rồi mới vào readings.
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
  // Khối "gửi điểm đo chờ duyệt" (sinh viên) và "hàng đợi duyệt" (giảng viên / quản trị viên).
  const reqSection = document.getElementById('gui-diem-do');
  const reqForm = document.getElementById('request-form');
  const reqFormTitle = document.getElementById('request-form-title');
  const reqMsg = document.getElementById('request-message');
  const reqChip = document.getElementById('request-chip');
  const reqBox = document.getElementById('request-list');
  const reqSubmit = document.getElementById('request-submit');
  const reqCancel = document.getElementById('request-cancel');
  const rStation = document.getElementById('r-sensorId');
  const rTime = document.getElementById('r-time');
  const rAqi = document.getElementById('r-aqi');
  const rPm = document.getElementById('r-pm25');
  const rCod = document.getElementById('r-cod');
  const rNote = document.getElementById('r-note');
  const rNoteCount = document.getElementById('count-note');
  const reviewSection = document.getElementById('duyet-diem-do');
  const reviewBox = document.getElementById('review-list');
  const reviewChip = document.getElementById('review-chip');
  const reviewMsg = document.getElementById('review-message');

  let stations = [];
  let readings = [];
  let chart = null;
  let editing = null;
  let activeQuick = '72h';
  let requests = [];
  let queue = [];
  let editingRequest = null;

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
    // Chọn trạm để xem thì mặc định gửi điểm đo cho đúng trạm đó, trừ khi đang sửa một bản đã gửi.
    if (rStation && station && !editingRequest && station.status === 'Hoạt động') rStation.value = station.id;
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
    if (reqForm) {
      const pick = reqForm.querySelector('select#r-sensorId');
      if (pick) {
        const keep = pick.value;
        const live = stations.filter((station) => station.status === 'Hoạt động');
        pick.textContent = '';
        pick.appendChild(new Option('Chọn trạm', ''));
        live.forEach((station) => pick.appendChild(new Option(station.name + ' · ' + station.location, station.id)));
        if (keep && live.some((station) => station.id === keep)) pick.value = keep;
        else if (stationSelect && stationSelect.value !== 'all') pick.value = stationSelect.value;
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

  /* ---------- Mốc 3 · nghiệp vụ ghi màn 6: sinh viên gửi điểm đo, giảng viên duyệt ---------- */

  function statusBadge(status) {
    const tone = { 'Chờ duyệt': 'tb', 'Đã duyệt': 'tot', 'Từ chối': 'xau' }[status] || 'kem';
    return ui.el('span', 'badge badge-' + tone, status || 'Chờ duyệt');
  }

  function syncNoteCount() {
    if (!rNoteCount) return;
    const len = String(rNote ? rNote.value : '').trim().length;
    rNoteCount.textContent = len + ' / tối thiểu 10 · tối đa 200 ký tự';
    rNoteCount.classList.toggle('is-short', len > 0 && len < 10);
  }

  function requestPayload() {
    return {
      userId: user.id,
      sensorId: rStation ? rStation.value : '',
      time: rTime ? rTime.value : '',
      aqi: rAqi ? rAqi.value : '',
      pm25: rPm ? rPm.value : '',
      cod: rCod ? rCod.value : '',
      note: rNote ? rNote.value : '',
    };
  }

  function showRequestErrors(errors) {
    [[rStation, 'sensorId'], [rTime, 'time'], [rAqi, 'aqi'], [rPm, 'pm25'], [rCod, 'cod'], [rNote, 'note']].forEach((pair) => {
      if (pair[0]) ui.setFieldError(pair[0], errors[pair[1]] || '');
    });
  }

  function resetRequestForm() {
    editingRequest = null;
    if (reqForm) reqForm.reset();
    if (reqFormTitle) reqFormTitle.textContent = 'Thêm điểm đo gửi giảng viên';
    if (reqSubmit) reqSubmit.textContent = 'Gửi điểm đo';
    if (reqCancel) reqCancel.hidden = true;
    if (rTime) rTime.value = toLocalInput(new Date());
    if (rStation && stationSelect && stationSelect.value !== 'all') rStation.value = stationSelect.value;
    syncNoteCount();
  }

  function renderRequests() {
    if (!reqBox || !reqSection || reqSection.hidden) return;
    ui.clear(reqBox);
    const waiting = requests.filter((row) => row.status === 'Chờ duyệt').length;
    if (reqChip) {
      reqChip.textContent = requests.length
        ? requests.length + ' bản gửi · ' + waiting + ' đang chờ duyệt'
        : 'Chưa gửi điểm đo nào';
      reqChip.classList.toggle('is-done', waiting > 0);
    }
    if (!requests.length) {
      ui.empty(reqBox, 'Chưa có điểm đo nào bạn gửi',
        'Điền số liệu đo tay ở khối trên rồi bấm "Gửi điểm đo". Bản gửi hiện ở đây để sửa hoặc rút khi chưa duyệt.');
      return;
    }
    const wrap = ui.el('div', 'table-scroll');
    const table = ui.el('table', 'data-table mini-table');
    const head = ui.el('tr');
    ['Trạm', 'Điểm gửi', 'Đo lúc', 'Trạng thái', 'Thao tác'].forEach((label) => head.appendChild(ui.el('th', null, label)));
    const thead = ui.el('thead');
    thead.appendChild(head);
    const body = ui.el('tbody');
    requests.forEach((row) => {
      const tr = ui.el('tr');
      const statusCell = ui.el('td');
      statusCell.append(
        statusBadge(row.status),
        ui.el('p', 'meta-note', row.status === 'Từ chối'
          ? 'Kết luận: ' + (row.reviewNote || 'không đạt yêu cầu')
          : 'Lý do: ' + (row.note || '—')),
      );
      const ops = ui.el('td');
      if (row.status === 'Chờ duyệt') {
        const edit = ui.el('button', 'btn btn-ghost btn-sm', 'Sửa');
        edit.type = 'button';
        edit.addEventListener('click', () => startRequestEdit(row));
        const drop = ui.el('button', 'btn btn-ghost btn-sm', 'Rút');
        drop.type = 'button';
        drop.addEventListener('click', () => withdraw(row));
        ops.append(edit, ' ', drop);
      } else {
        ops.appendChild(ui.el('span', 'meta-note', (row.reviewedBy || 'Hệ thống') + ' đã xử lý'));
      }
      tr.append(
        ui.el('td', null, row.station || row.sensorId),
        ui.el('td', null, 'AQI ' + row.aqi + ' · PM2.5 ' + (row.pm25 === null || row.pm25 === undefined ? '—' : row.pm25) +
          ' · COD ' + (row.cod === null || row.cod === undefined ? '—' : row.cod)),
        ui.el('td', null, aqi.formatTime(row.time)),
        statusCell,
        ops,
      );
      body.appendChild(tr);
    });
    table.append(thead, body);
    wrap.appendChild(table);
    reqBox.appendChild(wrap);
    reqBox.appendChild(ui.el('p', 'meta-note', 'Điểm đo chỉ vào bảng số liệu chung khi giảng viên bấm "Duyệt". Bản gần nhất gửi lúc ' +
      new Date(requests[0].createdAt).toLocaleString('vi-VN') + '.'));
  }

  function renderQueue() {
    if (!reviewBox || !reviewSection || reviewSection.hidden) return;
    ui.clear(reviewBox);
    const waiting = queue.filter((row) => row.status === 'Chờ duyệt').length;
    if (reviewChip) {
      reviewChip.textContent = waiting ? waiting + ' điểm đo chờ duyệt' : 'Hàng đợi đang trống';
      reviewChip.classList.toggle('is-done', waiting > 0);
    }
    if (!queue.length) {
      ui.empty(reviewBox, 'Chưa có sinh viên nào gửi điểm đo',
        'Bản gửi hiện ở đây kèm nút Duyệt / Từ chối. Duyệt thì điểm vào bảng readings, biểu đồ và KPI ngay.');
      return;
    }
    const wrap = ui.el('div', 'table-scroll');
    const table = ui.el('table', 'data-table mini-table');
    const head = ui.el('tr');
    ['Người gửi', 'Trạm', 'Điểm gửi', 'Đo lúc', 'Lý do', 'Trạng thái', 'Thao tác'].forEach((label) => head.appendChild(ui.el('th', null, label)));
    const thead = ui.el('thead');
    thead.appendChild(head);
    const body = ui.el('tbody');
    queue.forEach((row) => {
      const tr = ui.el('tr');
      const ops = ui.el('td');
      if (row.status !== 'Chờ duyệt') {
        ops.appendChild(ui.el('span', 'meta-note', (row.reviewedBy || 'Hệ thống') + ' đã xử lý'));
      } else {
        const ok = ui.el('button', 'btn btn-primary btn-sm', 'Duyệt');
        ok.type = 'button';
        ok.addEventListener('click', () => review(row, 'approve', ok));
        const no = ui.el('button', 'btn btn-ghost btn-sm', 'Từ chối');
        no.type = 'button';
        no.addEventListener('click', () => review(row, 'reject', no));
        ops.append(ok, ' ', no);
      }
      const stateCell = ui.el('td');
      stateCell.appendChild(statusBadge(row.status));
      tr.append(
        ui.el('td', null, row.studentName || row.userId),
        ui.el('td', null, row.station || row.sensorId),
        ui.el('td', null, 'AQI ' + row.aqi),
        ui.el('td', null, aqi.formatTime(row.time)),
        ui.el('td', null, row.note || '—'),
        stateCell,
        ops,
      );
      body.appendChild(tr);
    });
    table.append(thead, body);
    wrap.appendChild(table);
    reviewBox.appendChild(wrap);
  }

  function startRequestEdit(row) {
    editingRequest = row.id;
    if (reqFormTitle) reqFormTitle.textContent = 'Sửa bản gửi ' + (row.station || row.sensorId) + ' · ' + aqi.formatTime(row.time);
    if (rStation) rStation.value = row.sensorId;
    if (rTime) rTime.value = toLocalInput(row.time);
    if (rAqi) rAqi.value = String(row.aqi);
    if (rPm) rPm.value = row.pm25 === null || row.pm25 === undefined ? '' : String(row.pm25);
    if (rCod) rCod.value = row.cod === null || row.cod === undefined ? '' : String(row.cod);
    if (rNote) rNote.value = row.note || '';
    if (reqSubmit) reqSubmit.textContent = 'Lưu bản sửa';
    if (reqCancel) reqCancel.hidden = false;
    syncNoteCount();
    ui.message(reqMsg, 'success', 'Đang sửa bản gửi chưa duyệt. Đổi số liệu xong bấm "Lưu bản sửa".');
    if (rAqi) rAqi.focus();
  }

  async function withdraw(row) {
    if (!window.confirm('Rút điểm đo AQI ' + row.aqi + ' của trạm ' + (row.station || row.sensorId) + ' khỏi hàng đợi duyệt?')) return;
    const wasEditing = editingRequest === row.id;
    try {
      await api.deleteReadingRequest(row.id, user.id);
      requests = requests.filter((item) => item.id !== row.id);
      if (wasEditing) resetRequestForm();
      renderRequests();
      ui.message(reqMsg, 'success', 'Đã rút bản gửi khỏi hàng đợi duyệt.');
      if (window.GLShell && window.GLShell.toast) window.GLShell.toast('Đã rút điểm đo đã gửi.');
    } catch (error) {
      ui.message(reqMsg, 'error', error && error.message ? error.message : 'Không rút được bản gửi.');
    }
  }

  // Duyệt xong thì bảng số liệu, danh sách trạm, KPI và biểu đồ phải đổi theo ngay.
  async function reloadAfterReview() {
    const keepStation = stationSelect ? stationSelect.value : 'all';
    await fetchReadings();
    await fillStations();
    if (stationSelect) stationSelect.value = keepStation;
    render();
  }

  async function review(row, action, button) {
    let reason = '';
    if (action === 'reject') {
      reason = window.prompt('Nêu lý do từ chối để sinh viên biết cần sửa gì (tối thiểu 10 ký tự):', 'Điểm đo lệch quá xa các mốc lân cận.');
      if (reason === null) return;
      if (String(reason).trim().length < 10) {
        ui.message(reviewMsg, 'error', 'Lý do từ chối cần ít nhất 10 ký tự để sinh viên biết đường sửa.');
        return;
      }
    }
    button.disabled = true;
    button.textContent = action === 'approve' ? 'Đang duyệt…' : 'Đang từ chối…';
    try {
      if (action === 'approve') {
        const saved = await api.approveReadingRequest(row.id, user.id);
        await reloadAfterReview();
        ui.message(reviewMsg, 'success', 'Đã duyệt điểm đo của ' + (row.studentName || row.userId) +
          (saved ? ': AQI ' + saved.aqi + ' đã vào biểu đồ và bảng số liệu.' : '.'));
      } else {
        await api.rejectReadingRequest(row.id, String(reason).trim());
        ui.message(reviewMsg, 'success', 'Đã từ chối và ghi lý do cho ' + (row.studentName || row.userId) + '.');
      }
      queue = await api.getReadingRequests(null);
      requests = await api.getReadingRequests(user.id);
      renderQueue();
      renderRequests();
      if (window.GLShell && window.GLShell.toast) {
        window.GLShell.toast(action === 'approve' ? 'Đã duyệt điểm đo vào bảng số liệu.' : 'Đã từ chối điểm đo.');
      }
    } catch (error) {
      ui.message(reviewMsg, 'error', error && error.message ? error.message : 'Không xử lý được bản gửi.');
      button.disabled = false;
      button.textContent = action === 'approve' ? 'Duyệt' : 'Từ chối';
    }
  }

  async function onRequestSubmit(event) {
    event.preventDefault();
    if (!reqForm) return;
    ui.resetForm(reqForm);
    ui.message(reqMsg, '', '');
    const payload = requestPayload();
    const wasEdit = Boolean(editingRequest);
    const check = api.validateReadingRequest(payload);
    if (!check.ok) {
      showRequestErrors(check.errors);
      ui.message(reqMsg, 'error', 'Kiểm tra lại biểu mẫu: trạm đang hoạt động, thời gian không ở tương lai, AQI 0–500, lý do từ 10 đến 200 ký tự.');
      const focusMap = { sensorId: rStation, time: rTime, aqi: rAqi, pm25: rPm, cod: rCod, note: rNote };
      const first = Object.keys(check.errors)[0];
      if (focusMap[first]) focusMap[first].focus();
      return;
    }
    reqSubmit.disabled = true;
    reqSubmit.setAttribute('aria-busy', 'true');
    try {
      const saved = wasEdit
        ? await api.updateReadingRequest(editingRequest, payload, user.id)
        : await api.createReadingRequest(payload);
      resetRequestForm();
      requests = await api.getReadingRequests(user.id);
      renderRequests();
      if (canEdit) {
        queue = await api.getReadingRequests(null);
        renderQueue();
      }
      ui.message(reqMsg, 'success', (wasEdit ? 'Đã lưu thay đổi cho bản gửi AQI ' : 'Đã gửi điểm đo AQI ') + saved.aqi +
        ' của trạm ' + saved.station + ' lúc ' + aqi.formatTime(saved.time) + ' — trạng thái: Chờ duyệt.');
      if (window.GLShell && window.GLShell.toast) window.GLShell.toast('Đã gửi điểm đo chờ duyệt.');
      if (window.GLPageState) window.GLPageState.flash('success');
    } catch (error) {
      if (error && error.errors) showRequestErrors(error.errors);
      ui.message(reqMsg, 'error', error && error.message ? error.message : 'Không gửi được điểm đo.');
    } finally {
      reqSubmit.disabled = false;
      reqSubmit.removeAttribute('aria-busy');
    }
  }

  async function loadRequests() {
    if (reqBox && reqSection && !reqSection.hidden) ui.loading(reqBox, 2, 'row');
    if (reviewBox && reviewSection && !reviewSection.hidden) ui.loading(reviewBox, 2, 'row');
    try {
      requests = await api.getReadingRequests(user.id);
      queue = canEdit ? await api.getReadingRequests(null) : [];
      renderRequests();
      renderQueue();
    } catch (error) {
      const message = error && error.message ? error.message : 'Không đọc được hàng đợi điểm đo.';
      if (reqBox && reqSection && !reqSection.hidden) ui.error(reqBox, message, loadRequests);
      if (reviewBox && reviewSection && !reviewSection.hidden) ui.error(reviewBox, message, loadRequests);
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
      await loadRequests();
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
    if (reqForm && !editingRequest) resetRequestForm();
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
  if (reqForm) reqForm.addEventListener('submit', onRequestSubmit);
  if (rNote) rNote.addEventListener('input', syncNoteCount);
  if (reqCancel) reqCancel.addEventListener('click', () => {
    resetRequestForm();
    ui.message(reqMsg, '', '');
  });
  if (rStation) rStation.addEventListener('change', () => {
    ui.setFieldError(rStation, '');
  });

  // Khối nhập liệu để hidden trong HTML, chỉ mở cho vai trò có quyền ghi để người xem không thấy form rồi mất.
  // Người học không ghi thẳng vào readings mà gửi qua hàng đợi duyệt; giảng viên thì nhập trực tiếp được.
  const writeCard = document.getElementById('them-so-lieu');
  const lockNote = document.getElementById('reading-locked');
  if (writeCard) writeCard.hidden = !canEdit;
  if (lockNote) lockNote.hidden = canEdit;
  if (reqSection) reqSection.hidden = canEdit;
  if (reviewSection) reviewSection.hidden = !canEdit;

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

  return { reload: load, requests: loadRequests, state: () => ({ requests: requests, queue: queue }) };
})();

window.GreenLessonSensorDashboard = GreenLessonSensorDashboard;
