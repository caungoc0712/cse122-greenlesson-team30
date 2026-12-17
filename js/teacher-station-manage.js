// Màn 13 – Quản lý trạm cảm biến: bảng trạm (sensors + stationConfig), đổi ngưỡng có xác nhận, kiểm tra kết nối giả lập.
(() => {
  const el = (id) => document.getElementById(id);

  let term = '';
  let activeFilter = 'all';
  let selectedId = null;
  let pendingThreshold = null;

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
      .sort(function (a, b) { return String(b.recordedAt) < String(a.recordedAt) ? -1 : 1; });
  }

  function latest(id) {
    return readingsOf(id)[0] || null;
  }

  function fmtHour(iso) {
    if (!iso) return 'chưa có';
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? String(iso)
      : d.toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  }

  function visible() {
    return stations().filter(function (s) {
      const hay = (String(s.name) + ' ' + String(s.zone || s.location || '')).toLowerCase();
      const okTerm = !term || hay.indexOf(term) >= 0;
      const okActive = activeFilter === 'all' ? true
        : activeFilter === 'on' ? s.active !== false
        : s.active === false;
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
    el('station-detail').hidden = Boolean(active) && active !== 'success';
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
      const previous = currentState;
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
    if (back) back.addEventListener('click', function () { window.location.href = window.location.pathname; });
  });

  /* ---------- bảng ---------- */

  function renderTable() {
    const all = stations();
    const on = all.filter((s) => s.active !== false).length;
    el('station-summary').textContent = all.length + ' trạm · ' + on + ' đang bật · ngưỡng chỉnh được cho từng trạm.';

    const rows = visible();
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
      const over = last && s.threshold != null && last.aqi > s.threshold;
      const archived = s.status === 'Lưu trữ';
      return '<tr class="' + (archived ? 'is-archived' : '') + '">'
        + '<th scope="row"><button class="btn-icon" type="button" data-pick="' + s.id + '" aria-label="Mở cấu hình trạm ' + escapeHtml(s.name) + '">'
        + escapeHtml(s.name) + '</button></th>'
        + '<td>' + escapeHtml(s.zone || s.location || '—') + '</td>'
        + '<td>' + escapeHtml(s.model || '—') + '</td>'
        + '<td class="num">' + (s.threshold == null ? '—' : s.threshold) + '</td>'
        + '<td class="num"><span class="dot-row"><span class="reading-dot ' + dotClass(last, s, archived) + '" aria-hidden="true"></span>'
        + (last ? 'AQI ' + last.aqi + ' · ' + fmtHour(last.recordedAt) : 'chưa có số liệu') + '</span></td>'
        + '<td><span class="' + (archived ? 'tag tag-off' : 'tag') + '">' + (archived ? 'Lưu trữ' : 'Đang hoạt động') + '</span></td>'
        + '<td><span class="switch"><input type="checkbox" data-toggle="' + s.id + '"' + (s.active !== false && !archived ? ' checked' : '')
        + ' aria-label="Bật hoặc tắt trạm ' + escapeHtml(s.name) + '" /><span class="switch-track" aria-hidden="true"></span></span></td>'
        + (over ? '<td><span class="tag tag-bad">Vượt ngưỡng</span></td>' : '')
        + '</tr>';
    }).join('');

    el('st-foot').textContent = rows.length + ' trạm hiển thị · cột cuối là công tắc bật/tắt thu thập số liệu cho lớp.';

    el('st-body').querySelectorAll('[data-pick]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        selectedId = btn.dataset.pick;
        renderTable();
        renderDetail();
        el('h-detail').scrollIntoView({ block: 'nearest' });
      });
    });
    el('st-body').querySelectorAll('[data-toggle]').forEach(function (input) {
      input.addEventListener('change', function () {
        const st = stations().find((s) => s.id === input.dataset.toggle);
        saveStation(input.dataset.toggle, { active: input.checked });
        GLShell.toast('Trạm “' + st.name + '” đã ' + (input.checked ? 'bật thu số liệu.' : 'tắt tạm thời.'), input.checked ? '' : 'warn');
        renderTable();
        renderDetail();
        window.GLPageState.flash('success');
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
    const box = el('detail-body');
    const s = selectedId ? stations().find((row) => row.id === selectedId) : null;
    if (!s) {
      el('detail-name').textContent = 'Chưa chọn trạm';
      hideConfirm();
      GLShell.stateBox(box, 'empty', 'Chọn một trạm để cấu hình',
        'Bấm tên trạm ở bảng phía trên để xem ngưỡng, số liệu gần nhất và nút kiểm tra kết nối.',
        null);
      return;
    }
    el('detail-name').textContent = s.name;
    const list = readingsOf(s.id);

    box.innerHTML = '<div class="station-detail">'
      + '<div class="split-3">'
      + '<div class="stat"><p class="stat-k">AQI gần nhất</p><p class="stat-v">' + (list[0] ? list[0].aqi : '—') + '</p><p class="stat-sub">' + fmtHour(list[0] && list[0].recordedAt) + '</p></div>'
      + '<div class="stat"><p class="stat-k">PM2.5</p><p class="stat-v">' + (list[0] ? list[0].pm25 : '—') + '</p><p class="stat-sub">µg/m³</p></div>'
      + '<div class="stat"><p class="stat-k">Số lượt đo</p><p class="stat-v">' + list.length + '</p><p class="stat-sub">trong dữ liệu demo</p></div>'
      + '</div>'

      + '<div class="split-2">'
      + '<div class="field ro-field"><label for="d-zone">Khu vực</label><input id="d-zone" type="text" value="' + escapeHtml(s.zone || s.location || '') + '" /></div>'
      + '<div class="field"><label for="d-model">Model cảm biến</label>'
      + '<select id="d-model">'
      + ['SenseAir S8', 'Nova Partycl', 'Plantower PMS5003'].map(function (m) {
        return '<option value="' + m + '"' + (s.model === m ? ' selected' : '') + '>' + m + '</option>';
      }).join('') + '</select></div>'
      + '</div>'

      + '<div class="field"><label for="d-threshold">Ngưỡng AQI nhắc lớp</label>'
      + '<input id="d-threshold" type="number" min="20" max="300" step="5" value="' + (s.threshold == null ? 100 : s.threshold) + '" />'
      + '<p class="hint meta-note">Vượt ngưỡng thì dashboard sinh viên hiện banner cảnh báo.</p>'
      + '<p class="field-error" id="e-threshold" role="alert"></p></div>'

      + '<div class="switch-row"><span class="switch-text"><b>Cho lớp theo dõi trực tiếp</b>'
      + '<span>Tắt thì trạm vẫn lưu số liệu cũ nhưng không cập nhật mới.</span></span>'
      + '<span class="switch"><input id="d-active" type="checkbox"' + (s.active !== false ? ' checked' : '') + ' aria-label="Cho phép trạm ' + escapeHtml(s.name) + ' gửi số liệu mới" /><span class="switch-track" aria-hidden="true"></span></span></div>'

      + '<div class="row-actions">'
      + '<button class="btn btn-primary btn-sm" type="button" id="d-save">Lưu cấu hình</button>'
      + '<button class="btn btn-ghost btn-sm" type="button" id="d-check">Kiểm tra kết nối</button>'
      + '<button class="btn btn-ghost btn-sm" type="button" id="d-archive">' + (s.status === 'Lưu trữ' ? 'Khôi phục trạm' : 'Lưu trữ trạm') + '</button>'
      + '</div>'
      + '<p class="meta-note" id="d-status" role="status"></p>'
      + '<div id="check-result"></div>'

      + (list.length
        ? '<div class="table-wrap"><table class="data-table"><caption>Vài lượt đọc gần nhất của trạm.</caption>'
          + '<thead><tr><th scope="col">Thời gian</th><th scope="col" class="num">AQI</th><th scope="col" class="num">PM2.5</th><th scope="col" class="num">COD</th></tr></thead><tbody>'
          + list.slice(0, 5).map(function (r) {
            return '<tr><td>' + fmtHour(r.recordedAt) + '</td><td class="num">' + r.aqi + '</td><td class="num">' + r.pm25 + '</td><td class="num">' + r.cod + '</td></tr>';
          }).join('') + '</tbody></table></div>'
        : '')
      + '</div>';

    el('d-active').addEventListener('change', function () {
      saveStation(s.id, { active: this.checked });
      GLShell.toast('Trạm “' + s.name + '” ' + (this.checked ? 'đã bật.' : 'đã tắt.'), this.checked ? '' : 'warn');
      renderTable();
      window.GLPageState.flash('success');
    });
    el('d-save').addEventListener('click', function () { saveConfig(s); });
    el('d-check').addEventListener('click', function () { checkConnection(s); });
    el('d-archive').addEventListener('click', function () { toggleArchive(s); });
  }

  function saveConfig(s) {
    const zoneInput = el('d-zone');
    const thresholdInput = el('d-threshold');
    const box = el('e-threshold');
    const statusNote = el('d-status');
    const zone = zoneInput.value.trim();
    const raw = thresholdInput.value.trim();
    const value = Number(raw);
    let okZone = GLShell.fieldError(zoneInput, box, !zone ? 'Khu vực không được để trống.' : '');
    let okThreshold = true;
    if (okZone) {
      okThreshold = GLShell.fieldError(thresholdInput, box,
        !raw ? 'Nhập ngưỡng AQI cho trạm.'
          : !Number.isFinite(value) || value < 20 || value > 300 ? 'Ngưỡng phải là số từ 20 đến 300.' : '');
    }
    if (!okZone || !okThreshold) {
      GLShell.toast('Chưa lưu: khu vực hoặc ngưỡng chưa hợp lệ.', 'err');
      return;
    }
    if (value !== s.threshold) {
      pendingThreshold = { id: s.id, value: value, old: s.threshold, name: s.name, zone: zone, model: el('d-model').value, active: el('d-active').checked };
      el('confirm-text').textContent = 'Đổi ngưỡng AQI trạm “' + s.name + '” từ '
        + (s.threshold == null ? 'chưa đặt' : s.threshold) + ' sang ' + value
        + '? Cảnh báo gửi cho cả lớp sẽ theo ngưỡng mới.';
      el('confirm-bar').hidden = false;
      statusNote.textContent = 'Đang chờ bạn xác nhận ở cuối panel.';
      return;
    }
    saveStation(s.id, { zone: zone, threshold: value, model: el('d-model').value, active: el('d-active').checked });
    statusNote.textContent = 'Đã lưu lúc ' + new Date().toLocaleTimeString('vi-VN') + '.';
    GLShell.toast('Đã lưu cấu hình trạm “' + s.name + '”.');
    renderTable();
    renderDetail();
    window.GLPageState.flash('success');
  }

  function toggleArchive(s) {
    const next = s.status === 'Lưu trữ' ? 'Hoạt động' : 'Lưu trữ';
    saveStation(s.id, { status: next, active: next === 'Hoạt động' });
    const sensors = GLStore.list('sensors').map(function (row) {
      return row.id === s.id ? Object.assign({}, row, { status: next }) : row;
    });
    GLStore.replace('sensors', sensors);
    GLShell.toast(next === 'Lưu trữ' ? 'Đã lưu trữ trạm “' + s.name + '”.' : 'Đã khôi phục trạm “' + s.name + '”.',
      next === 'Lưu trữ' ? 'warn' : '');
    renderTable();
    renderDetail();
    window.GLPageState.flash('success');
  }

  /* ---------- kiểm tra kết nối giả lập ---------- */

  function checkConnection(s) {
    const out = el('check-result');
    const btn = el('d-check');
    if (btn) btn.disabled = true;
    GLShell.stateBox(out, 'loading', 'Đang gọi trạm…', 'Chờ phản hồi từ modem của “' + s.name + '” (mô phỏng 0,8 giây).', null);
    setTimeout(function () {
      if (btn) btn.disabled = false;
      const fail = ALWAYS_FAIL.indexOf(s.name) >= 0 || Math.random() < 0.3;
      if (fail) {
        GLShell.stateBox(out, 'error', 'Không kết nối được trạm ' + s.name,
          'Modem không trả lời sau 3 lần thử. Kiểm tra nguồn và sim truyền, rồi bấm Thử lại.',
          { label: 'Thử lại', onClick: function () { checkConnection(s); } });
        GLShell.toast('Trạm ' + s.name + ' mất kết nối.', 'err');
        return;
      }
      const latency = 90 + Math.round(Math.random() * 420);
      const fresh = fakeReading(s);
      renderTable();
      const again = el('check-result');
      GLShell.stateBox(again, 'success', 'Trạm phản hồi tốt',
        'Độ trễ ' + latency + ' ms · vừa nhận AQI ' + fresh.aqi + ', PM2.5 ' + fresh.pm25 + ' µg/m³.',
        { label: 'Kiểm tra lại', onClick: function () { checkConnection(s); } });
      GLShell.toast('Kết nối OK (' + latency + ' ms).');
      window.GLPageState.flash('success');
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

  /* ---------- thêm trạm ---------- */

  function addStation() {
    term = el('st-search').value = '';
    activeFilter = el('st-active').value = 'all';
    const created = GLStore.create('sensors', {
      name: 'Trạm mới ' + (GLStore.list('sensors').length + 1),
      location: 'Việt Nam',
      status: 'Hoạt động',
    });
    saveStation(created.id, {
      name: created.name, zone: 'Nội thành', model: 'SenseAir S8', threshold: 100, active: true, status: 'Hoạt động',
    });
    selectedId = created.id;
    GLShell.toast('Đã thêm trạm nháp – điền khu vực rồi Lưu cấu hình.');
    renderTable();
    renderDetail();
    window.GLPageState.flash('success');
    el('h-detail').scrollIntoView({ block: 'nearest' });
  }

  function hideConfirm() {
    pendingThreshold = null;
    el('confirm-bar').hidden = true;
  }

  /* ---------- khởi động ---------- */

  function boot() {
    showPageState('loading');
    GLShell.skeleton(el('st-state').querySelector('.skeleton-slot'), 4);

    if (!window.GLStore) {
      showPageState('error');
      el('station-summary').textContent = 'Không đọc được dữ liệu: tầng GLStore chưa nạp xong.';
      return;
    }
    GLStore.load()
      .then(function (db) {
        if (!db || !Array.isArray(db.sensors)) throw new Error('Thiếu danh sách sensors');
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
  el('confirm-no').addEventListener('click', function () {
    hideConfirm();
    el('d-status').textContent = 'Đã huỷ việc đổi ngưỡng.';
    renderDetail();
  });
  el('confirm-yes').addEventListener('click', function () {
    if (!pendingThreshold) return;
    const s = stations().find((row) => row.id === pendingThreshold.id);
    const draft = pendingThreshold;
    hideConfirm();
    if (!s) return;
    saveStation(s.id, { zone: draft.zone, threshold: draft.value, model: draft.model, active: draft.active });
    GLShell.toast('Đã đổi ngưỡng trạm “' + s.name + '” sang ' + draft.value + '.');
    renderTable();
    renderDetail();
    const note = el('d-status');
    if (note) note.textContent = 'Ngưỡng mới có hiệu lực từ ' + new Date().toLocaleTimeString('vi-VN') + '.';
    window.GLPageState.flash('success');
  });

  GLShell.init({ role: 'teacher', active: 'teacher-station-manage' });
  boot();
})();
