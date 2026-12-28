// Màn 13 – Quản lý trạm cảm biến: bảng trạm (sensors + stationConfig), đổi ngưỡng có xác nhận, kiểm tra kết nối giả lập.
(() => {
  const el = (id) => document.getElementById(id);

  let term = '';
  let activeFilter = 'all';
  let selectedId = null;
  let creating = false;
  let pendingAction = null;
  let connectionTimer;

  // Trạm Cần Thơ luôn trả lỗi để giảng viên thấy được trạng thái lỗi của màn.
  const ALWAYS_FAIL = ['Cần Thơ'];

  /* ---------- hợp nhất nguồn dữ liệu ---------- */

  function stations() {
    const cfg = GLStore.list('stationConfig');
    const rows = GLStore.list('sensors').map(function (sensor) {
      return Object.assign({ status: 'Hoạt động' }, sensor, cfg[sensor.id] || {}, { id: sensor.id });
    });
    Object.keys(cfg).forEach(function (id) {
      if (!rows.some((row) => row.id === id)) rows.push(Object.assign({ status: 'Hoạt động' }, cfg[id], { id: id }));
    });
    return rows;
  }

  // stationConfig trong db là object nên ghi trực tiếp, không dùng GLStore.create (mong đợi mảng).
  function saveStation(id, patch) {
    const cfg = Object.assign({}, GLStore.list('stationConfig'));
    cfg[id] = Object.assign({}, cfg[id], patch);
    GLStore.replace('stationConfig', cfg);
  }

  function readingsOf(id) {
    return GLStore.list('readings')
      .filter((r) => r.sensorId === id)
      .sort(function (a, b) { return new Date(b.recordedAt) - new Date(a.recordedAt); });
  }

  function latest(id) {
    return readingsOf(id)[0] || null;
  }

  function fmtHour(iso) {
    if (!iso) return 'chưa có';
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? escapeHtml(iso)
      : d.toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  }

  function visible(all) {
    return all.filter(function (s) {
      const hay = (String(s.name) + ' ' + String(s.zone || s.location || '')).toLowerCase();
      const okTerm = !term || hay.indexOf(term) >= 0;
      const archived = s.status === 'Lưu trữ';
      const okActive = activeFilter === 'all' || (archived
        ? activeFilter === 'archived'
        : activeFilter === (s.active === false ? 'off' : 'on'));
      return okTerm && okActive;
    });
  }

  /* ---------- bốn màn trạng thái cấp trang ---------- */

  const stateHost = document.querySelector('[data-state-host]');
  const pageStateBoxes = Array.from(document.querySelectorAll('[data-page-state]'));
  const previewState = new URLSearchParams(location.search).get('state');
  let demoState = pageStateBoxes.some(box => box.dataset.pageState === previewState) ? previewState : '';
  let currentState = '';
  let flashTimer;

  function showPageState(kind) {
    clearTimeout(flashTimer);
    currentState = kind;
    const active = demoState || kind;
    pageStateBoxes.forEach(box => { box.hidden = box.dataset.pageState !== active; });
    stateHost.hidden = Boolean(active);
    stateHost.setAttribute('aria-busy', String(active === 'loading'));
    const blocked = active === 'loading' || active === 'error';
    el('station-detail').hidden = blocked || (!creating && (!selectedId || active === 'empty'));
    el('add-station').disabled = blocked;
    el('st-search').disabled = el('st-active').disabled = blocked;
  }

  // Khi giảng viên thao tác, thoát chế độ xem trước và dùng lại trạng thái thật.
  if (demoState) {
    const exitPreview = function (event) {
      if (!demoState || !event.target.closest('button, a, input, select')) return;
      main.removeEventListener('click', exitPreview, true);
      main.removeEventListener('input', exitPreview, true);
      demoState = '';
      const url = new URL(location.href);
      url.searchParams.delete('state');
      history.replaceState(null, '', url);
      showPageState(currentState);
    };
    const main = document.querySelector('.app-main');
    main.addEventListener('click', exitPreview, true);
    main.addEventListener('input', exitPreview, true);
  }

  window.GLPageState = {
    show: showPageState,
    clear: function () { showPageState(''); },
    flash: function (kind) {
      const previous = currentState === 'success' ? '' : currentState;
      showPageState(kind);
      flashTimer = setTimeout(() => showPageState(previous), 4000);
    },
  };

  pageStateBoxes.forEach(function (box) {
    var retry = box.querySelector('[data-state-retry]');
    if (retry) retry.addEventListener('click', boot);
    var add = box.querySelector('[data-state-add]');
    if (add) add.addEventListener('click', addStation);
    const clear = box.querySelector('[data-state-clear]');
    if (clear) clear.addEventListener('click', function () {
      term = el('st-search').value = '';
      activeFilter = el('st-active').value = 'all';
      renderTable();
    });
    var back = box.querySelector('[data-state-back]');
    if (back) back.addEventListener('click', renderTable);
  });

  /* ---------- bảng ---------- */

  function renderTable() {
    const all = stations();
    const on = all.filter((s) => s.active !== false && s.status !== 'Lưu trữ').length;
    el('station-summary').textContent = all.length + ' trạm · ' + on + ' đang bật · ngưỡng chỉnh được cho từng trạm.';

    const rows = visible(all);
    if (!creating && !rows.some((row) => row.id === selectedId)) {
      selectedId = rows.length ? rows[0].id : null;
      renderDetail();
    }
    el('table-count').textContent = rows.length + '/' + all.length + ' trạm';

    if (!rows.length) {
      showPageState('empty');
      el('st-empty').querySelector('[data-state-clear]').hidden = !all.length;
      el('st-empty').querySelector('[data-state-add]').hidden = Boolean(all.length);
      if (!all.length) {
        el('st-empty').querySelector('.state-title').textContent = 'Chưa có trạm quan trắc nào';
        el('st-empty').querySelector('.state-text').textContent =
          'Danh sách trạm đang trống. Thêm trạm đầu tiên để lớp có số liệu theo dõi.';
      } else {
        el('st-empty').querySelector('.state-title').textContent = 'Không trạm nào khớp bộ lọc';
        el('st-empty').querySelector('.state-text').textContent =
          'Đang có ' + all.length + ' trạm nhưng bị ẩn vì tìm kiếm hoặc lọc trạng thái. Xoá bộ lọc để xem lại.';
      }
      el('st-foot').textContent = '—';
      return;
    }

    showPageState('');
    el('st-body').innerHTML = rows.map(function (s) {
      const last = latest(s.id);
      const over = s.active !== false && s.status !== 'Lưu trữ' && last && s.threshold != null && last.aqi > s.threshold;
      const archived = s.status === 'Lưu trữ';
      return '<tr class="' + (archived ? 'is-archived' : '') + '">'
        + '<th scope="row"><button class="btn-icon" type="button" data-pick="' + escapeHtml(s.id) + '" aria-label="Mở cấu hình trạm ' + escapeHtml(s.name) + '">'
        + escapeHtml(s.name) + '</button></th>'
        + '<td>' + escapeHtml(s.zone || s.location || '—') + '</td>'
        + '<td>' + escapeHtml(s.model || '—') + '</td>'
        + '<td class="num">' + (s.threshold == null ? '—' : escapeHtml(s.threshold)) + '</td>'
        + '<td class="num"><span class="dot-row"><span class="reading-dot ' + dotClass(last, s, archived) + '" aria-hidden="true"></span>'
        + (last ? 'AQI ' + escapeHtml(last.aqi) + ' · ' + fmtHour(last.recordedAt) : 'chưa có số liệu') + '</span></td>'
        + '<td><span class="' + (archived || s.active === false ? 'tag tag-off' : 'tag') + '">' + (archived ? 'Lưu trữ' : s.active === false ? 'Đang tắt' : 'Đang bật') + '</span>'
        + (over ? ' <span class="tag tag-bad">Vượt ngưỡng</span>' : '') + '</td>'
        + '<td><span class="switch"><input type="checkbox" data-toggle="' + escapeHtml(s.id) + '"' + (archived ? ' disabled' : s.active !== false ? ' checked' : '')
        + ' aria-label="Bật hoặc tắt trạm ' + escapeHtml(s.name) + '" /><span class="switch-track" aria-hidden="true"></span></span></td>'
        + '</tr>';
    }).join('');

    el('st-foot').textContent = rows.length + ' trạm hiển thị · cột cuối là công tắc bật/tắt thu thập số liệu cho lớp.';

    el('st-body').querySelectorAll('[data-pick]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        creating = false;
        selectedId = btn.dataset.pick;
        renderDetail();
        el(el('d-name').disabled ? 'd-archive' : 'd-name').focus();
      });
    });
    el('st-body').querySelectorAll('[data-toggle]').forEach(function (input) {
      input.addEventListener('change', function () {
        const st = all.find((s) => s.id === input.dataset.toggle);
        if (!st || st.status === 'Lưu trữ') return;
        const message = 'Trạm “' + st.name + '” đã ' + (input.checked ? 'bật thu số liệu.' : 'tắt tạm thời.');
        if (!commit(function () { saveStation(st.id, { active: input.checked }); }, message)) {
          input.checked = !input.checked;
        }
      });
    });
  }

  function dotClass(last, s, archived) {
    if (archived || s.active === false) return 'off';
    if (!last) return 'off';
    if (s.threshold != null && last.aqi > s.threshold) return last.aqi > s.threshold + 40 ? 'bad' : 'warn';
    return '';
  }

  function escapeHtml(text) {
    return String(text == null ? '' : text)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /* ---------- panel cấu hình ---------- */

  function renderDetail() {
    hideConfirm();
    clearTimeout(connectionTimer);
    const station = stations().find((row) => row.id === selectedId);
    el('station-detail').hidden = Boolean(demoState && demoState !== 'success') || (!station && !creating);
    if (!station && !creating) return;
    const s = station || { name: '', zone: '', threshold: 100 };
    const archived = s.status === 'Lưu trữ';
    el('h-detail').textContent = creating ? 'Thêm trạm cảm biến' : 'Cấu hình trạm';
    el('detail-name').textContent = s.name;
    el('station-form').reset();
    el('d-name').value = s.name;
    el('d-zone').value = s.zone || s.location || '';
    if (s.model) el('d-model').value = s.model;
    el('d-threshold').value = s.threshold == null ? 100 : s.threshold;
    el('d-active').checked = !archived && s.active !== false;
    ['name', 'zone', 'model', 'threshold'].forEach(function (field) {
      GLShell.fieldError(el('d-' + field), el('e-' + field), '');
      el('d-' + field).disabled = archived;
    });
    el('d-active').disabled = archived;
    el('d-save').hidden = el('d-cancel').hidden = archived;
    el('d-save').textContent = creating ? 'Thêm trạm' : 'Lưu cấu hình';
    el('d-cancel').textContent = creating ? 'Huỷ thêm trạm' : 'Huỷ thay đổi';
    el('d-check').hidden = creating || archived;
    el('d-check').disabled = s.active === false || archived;
    el('d-archive').hidden = creating;
    el('d-archive').textContent = archived ? 'Khôi phục trạm' : 'Lưu trữ trạm';
    el('d-archive').classList.toggle('btn-danger', !archived);
    el('d-status').textContent = archived ? 'Trạm đã lưu trữ. Khôi phục để sửa cấu hình.' : '';
    el('check-result').hidden = true;
    const list = station ? readingsOf(s.id) : [];
    const last = list[0];
    el('station-stats').hidden = creating;
    el('station-stats').innerHTML = '<div class="stat"><p class="stat-k">AQI gần nhất</p><p class="stat-v">' + (last ? escapeHtml(last.aqi) : '—') + '</p><p class="stat-sub">' + fmtHour(last && last.recordedAt) + '</p></div>'
      + '<div class="stat"><p class="stat-k">PM2.5</p><p class="stat-v">' + (last ? escapeHtml(last.pm25) : '—') + '</p><p class="stat-sub">µg/m³</p></div>'
      + '<div class="stat"><p class="stat-k">Số lượt đo</p><p class="stat-v">' + list.length + '</p><p class="stat-sub">trong dữ liệu demo</p></div>';
    el('station-history').hidden = !list.length;
    el('station-history').innerHTML = list.length
      ? '<table class="data-table"><caption>Các lượt đo gần nhất của trạm.</caption>'
        + '<thead><tr><th scope="col">Thời gian</th><th scope="col" class="num">AQI</th><th scope="col" class="num">PM2.5</th><th scope="col" class="num">COD</th></tr></thead><tbody>'
        + list.slice(0, 5).map(function (r) {
          return '<tr><td>' + fmtHour(r.recordedAt) + '</td><td class="num">' + escapeHtml(r.aqi) + '</td><td class="num">' + escapeHtml(r.pm25) + '</td><td class="num">' + escapeHtml(r.cod) + '</td></tr>';
        }).join('') + '</tbody></table>'
      : '';
  }

  function commit(write, message) {
    let savedId;
    try {
      savedId = GLStore.transaction(write);
    } catch (error) {
      el('st-error').querySelector('.state-title').textContent = 'Không lưu được thay đổi';
      el('st-error').querySelector('.state-text').textContent = 'Kiểm tra dung lượng và quyền lưu dữ liệu trên trình duyệt, rồi tải lại dữ liệu.';
      showPageState('error');
      GLShell.toast('Không lưu được thay đổi. Dữ liệu cũ vẫn còn.', 'err');
      return false;
    }
    if (savedId) {
      selectedId = savedId;
      term = el('st-search').value = '';
      activeFilter = el('st-active').value = 'all';
    }
    creating = false;
    renderTable();
    renderDetail();
    el('st-success').querySelector('.state-title').textContent = message;
    el('st-success').querySelector('.state-text').textContent = 'Thay đổi đã được lưu trên trình duyệt này.';
    GLShell.toast(message);
    window.GLPageState.flash('success');
    return true;
  }

  function askConfirmation(text, label, action) {
    clearTimeout(connectionTimer);
    el('d-check').disabled = true;
    el('check-result').hidden = true;
    pendingAction = action;
    el('d-status').textContent = '';
    el('confirm-text').textContent = text;
    el('confirm-yes').textContent = label;
    el('confirm-bar').hidden = false;
    el('confirm-no').focus();
  }

  function hideConfirm() {
    if (pendingAction) {
      const station = stations().find((row) => row.id === selectedId);
      el('d-check').disabled = !station || station.active === false;
    }
    pendingAction = null;
    el('confirm-bar').hidden = true;
  }

  function addStation() {
    creating = true;
    selectedId = null;
    showPageState('');
    renderDetail();
    el('d-name').focus();
  }

  function saveConfig(event) {
    event.preventDefault();
    hideConfirm();
    const all = stations();
    const station = all.find((row) => row.id === selectedId);
    if (!creating && (!station || station.status === 'Lưu trữ')) return;
    const name = el('d-name').value.trim().replace(/\s+/g, ' ');
    const zone = el('d-zone').value.trim();
    const model = el('d-model').value;
    const threshold = Number(el('d-threshold').value);
    const duplicate = all.some(function (row) {
      return row.id !== selectedId && String(row.name).trim().toLowerCase() === name.toLowerCase();
    });
    const errors = {
      name: !name ? 'Nhập tên trạm.' : name.length > 100 ? 'Tên trạm tối đa 100 ký tự.' : duplicate ? 'Tên trạm đã được dùng.' : '',
      zone: !zone ? 'Nhập khu vực đặt trạm.' : zone.length > 120 ? 'Khu vực tối đa 120 ký tự.' : '',
      model: !model ? 'Chọn model cảm biến.' : '',
      threshold: !el('d-threshold').value ? 'Nhập ngưỡng AQI.'
        : !Number.isFinite(threshold) || !el('d-threshold').validity.valid ? 'Nhập số từ 20 đến 300, chia hết cho 5.' : '',
    };
    Object.keys(errors).forEach(function (field) {
      GLShell.fieldError(el('d-' + field), el('e-' + field), errors[field]);
    });
    const invalid = Object.keys(errors).find((field) => errors[field]);
    if (invalid) {
      el('d-' + invalid).focus();
      return;
    }
    const config = { name, zone, model, threshold, active: el('d-active').checked, status: 'Hoạt động' };
    const save = function () {
      const message = (station ? 'Đã lưu cấu hình trạm “' : 'Đã thêm trạm “') + name + '” · ngưỡng AQI ' + threshold + '.';
      commit(function () {
        const sensor = { name, zone, status: config.status, updatedAt: new Date().toISOString() };
        let id = station && station.id;
        if (station && GLStore.find('sensors', station.id)) {
          GLStore.update('sensors', station.id, sensor);
        } else {
          if (station) sensor.id = station.id;
          sensor.location = 'Việt Nam';
          sensor.params = ['AQI', 'PM2.5', 'COD'];
          id = GLStore.create('sensors', sensor).id;
        }
        saveStation(id, config);
        return id;
      }, message);
    };
    if (station && threshold !== (station.threshold == null ? 100 : station.threshold)) {
      askConfirmation('Đổi ngưỡng AQI trạm “' + station.name + '” từ ' + (station.threshold ?? 'chưa đặt')
        + ' sang ' + threshold + '?', 'Đổi ngưỡng', save);
    } else {
      save();
    }
  }

  function toggleArchive() {
    const station = stations().find((row) => row.id === selectedId);
    if (!station) return;
    const restoring = station.status === 'Lưu trữ';
    const label = restoring ? 'Khôi phục trạm' : 'Lưu trữ trạm';
    const prompt = label + ' “' + station.name + '”? ' + (restoring
      ? 'Trạm sẽ dùng lại cấu hình đã lưu.'
      : 'Trạm sẽ ngừng thu số liệu. Toàn bộ lịch sử đo vẫn được giữ lại.');
    askConfirmation(prompt, label, function () {
      const status = restoring ? 'Hoạt động' : 'Lưu trữ';
      const active = restoring && station.activeBeforeArchive !== false;
      const message = (restoring ? 'Đã khôi phục trạm “' : 'Đã lưu trữ trạm “') + station.name + '”.';
      commit(function () {
        // Một số trạm cũ chỉ có cấu hình. Tạo bản ghi trạm trước khi đổi trạng thái.
        if (!GLStore.find('sensors', station.id)) {
          GLStore.create('sensors', { id: station.id, name: station.name, location: station.zone || 'Việt Nam', params: ['AQI'], status: 'Hoạt động' });
        }
        const updatedAt = new Date().toISOString();
        if (restoring) GLStore.update('sensors', station.id, { status, updatedAt });
        else GLStore.archive('sensors', station.id, { updatedAt });
        saveStation(station.id, { status, active, activeBeforeArchive: restoring ? undefined : station.active !== false });
      }, message);
    });
  }

  /* ---------- kiểm tra kết nối giả lập ---------- */

  function checkConnection(s) {
    const out = el('check-result');
    const btn = el('d-check');
    out.hidden = false;
    btn.disabled = true;
    GLShell.stateBox(out, 'loading', 'Đang gọi trạm…', 'Chờ phản hồi từ modem của “' + escapeHtml(s.name) + '” (mô phỏng 0,8 giây).', null);
    connectionTimer = setTimeout(function () {
      btn.disabled = false;
      const fail = ALWAYS_FAIL.indexOf(s.name) >= 0 || Math.random() < 0.3;
      if (fail) {
        GLShell.stateBox(out, 'error', 'Không kết nối được trạm ' + escapeHtml(s.name),
          'Modem không trả lời sau 3 lần thử. Kiểm tra nguồn và sim truyền, rồi bấm Thử lại.',
          { label: 'Thử lại', onClick: function () { checkConnection(s); } });
        GLShell.toast('Trạm ' + s.name + ' mất kết nối.', 'err');
        return;
      }
      const latency = 90 + Math.round(Math.random() * 420);
      let fresh;
      if (!commit(function () { fresh = fakeReading(s); }, 'Đã lưu số đo mới của trạm “' + s.name + '”.')) return;
      const again = el('check-result');
      GLShell.stateBox(again, 'success', 'Trạm phản hồi tốt',
        'Độ trễ ' + latency + ' ms · vừa nhận AQI ' + fresh.aqi + ', PM2.5 ' + fresh.pm25 + ' µg/m³.',
        { label: 'Kiểm tra lại', onClick: function () { checkConnection(s); } });
      again.hidden = false;
    }, 800);
  }

  function fakeReading(s) {
    const base = (latest(s.id) || { aqi: 95, pm25: 24 }).aqi;
    const aqi = Math.max(12, Math.min(260, Math.round(base + (Math.random() - 0.5) * 34)));
    const row = GLStore.create('readings', {
      sensorId: s.id,
      aqi: aqi,
      pm25: Math.round(aqi * 0.29),
      cod: Math.round(18 + Math.random() * 12),
      recordedAt: new Date().toISOString(),
    });
    return row;
  }

  /* ---------- khởi động ---------- */

  function boot() {
    hideConfirm();
    clearTimeout(connectionTimer);
    showPageState('loading');
    GLShell.skeleton(el('st-state').querySelector('.skeleton-slot'), 4);

    if (!window.GLStore) {
      showPageState('error');
      el('station-summary').textContent = 'Không đọc được dữ liệu: tầng GLStore chưa nạp xong.';
      return;
    }
    GLStore.load({ strict: true })
      .then(function (db) {
        creating = false;
        if (!db || !Array.isArray(db.sensors) || !Array.isArray(db.readings)) {
          throw new Error('Thiếu danh sách trạm hoặc số đo.');
        }
        selectedId = (stations()[0] || {}).id || null;
        renderTable();
        renderDetail();
      })
      .catch(function (error) {
        showPageState('error');
        el('station-summary').textContent = 'Không tải được cấu hình trạm – '
          + (error && error.message ? error.message : 'lỗi không xác định') + '.';
      });
  }

  el('st-search').addEventListener('input', function () {
    term = this.value.trim().toLowerCase();
    renderTable();
  });
  el('st-active').addEventListener('change', function () {
    activeFilter = this.value;
    renderTable();
  });
  el('add-station').addEventListener('click', addStation);
  el('station-form').addEventListener('submit', saveConfig);
  el('station-form').addEventListener('input', hideConfirm);
  el('d-archive').addEventListener('click', toggleArchive);
  el('d-cancel').addEventListener('click', function () {
    creating = false;
    renderTable();
    renderDetail();
  });
  el('d-check').addEventListener('click', function () {
    const station = stations().find((row) => row.id === selectedId);
    if (station && station.status !== 'Lưu trữ' && station.active !== false) checkConnection(station);
  });
  el('confirm-no').addEventListener('click', function () {
    hideConfirm();
    el('d-status').textContent = 'Đã huỷ thao tác. Dữ liệu trạm được giữ nguyên.';
    el(el('d-cancel').hidden ? 'd-archive' : 'd-cancel').focus();
  });
  el('confirm-yes').addEventListener('click', function () {
    const action = pendingAction;
    hideConfirm();
    if (action) action();
  });

  GLShell.init({ role: 'teacher', active: 'teacher-station-manage' });
  boot();
})();
