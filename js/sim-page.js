// Màn 8 · pages/student-recycle-sim.html — nạp thùng rác + món rác từ API, khởi động mô phỏng,
// lưu kết quả từng vòng vào kho demo (GLStore.simResults) rồi hiển thị lịch sử của sinh viên.
const GreenLessonSimPage = (() => {
  const api = window.GreenLessonAPI;
  const ui = window.GreenLessonUI;
  const access = window.GreenLessonAccess;
  // Khung ứng dụng + guard vai trò do js/shell.js lo (key menu: student-recycle-sim).
  if (window.GLShell) window.GLShell.init({ role: 'student', active: 'student-recycle-sim' });
  const user = access ? access.require({ roles: ['student'], returnTo: 'student-recycle-sim.html' }) : { id: 'u3' };
  if (!user) return null;

  const stage = document.getElementById('sim-stage');
  const tray = document.getElementById('sim-tray');
  const binsBox = document.getElementById('sim-bins');
  const summary = document.getElementById('sim-summary');
  const count = document.getElementById('sim-total');
  const historyBox = document.getElementById('sim-history');
  const saveNote = document.getElementById('sim-save-note');
  const chip = document.getElementById('sim-store-chip');

  function stamp(value) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString('vi-VN');
  }

  // Bảng lịch sử là bằng chứng màn 8 ghi thật xuống kho (GLStore.simResults), không chỉ tính điểm trên màn hình.
  async function renderHistory() {
    if (!historyBox) return;
    let rows = [];
    try {
      rows = await api.getSimResults(user.id, 20);
    } catch (error) {
      ui.error(historyBox, error && error.message ? error.message : 'Không đọc được kết quả đã lưu.', renderHistory);
      return;
    }
    ui.clear(historyBox);
    if (chip) {
      chip.textContent = rows.length ? 'Đã lưu ' + rows.length + ' vòng vào kho demo' : 'Chưa có vòng nào được lưu';
      chip.classList.toggle('is-done', rows.length > 0);
    }
    if (!rows.length) {
      ui.empty(historyBox, 'Chưa có kết quả nào của bạn', 'Chơi hết một vòng 8 món thì bảng này liệt kê điểm, độ chính xác và số món chọn sai.');
      return;
    }
    const best = rows.reduce((max, row) => (row.score > max ? row.score : max), 0);
    const wrap = ui.el('div', 'table-scroll');
    const table = ui.el('table', 'data-table mini-table');
    const head = ui.el('tr');
    ['Thời gian', 'Điểm', 'Đúng', 'Lượt thả', 'Chính xác', 'Món cần xem lại'].forEach((label) => head.appendChild(ui.el('th', null, label)));
    const thead = ui.el('thead');
    thead.appendChild(head);
    const body = ui.el('tbody');
    rows.slice(0, 6).forEach((row) => {
      const tr = ui.el('tr');
      const miss = (row.mistakes || []).map((item) => item.name).join(', ');
      tr.append(
        ui.el('td', null, stamp(row.at)),
        ui.el('td', 'num', row.score === best ? row.score + ' ★' : String(row.score)),
        ui.el('td', 'num', row.correct + '/' + row.roundSize),
        ui.el('td', 'num', String(row.attempts)),
        ui.el('td', 'num', row.accuracy + '%'),
        ui.el('td', null, miss || 'Không có món sai'),
      );
      body.appendChild(tr);
    });
    table.append(thead, body);
    wrap.appendChild(table);
    historyBox.appendChild(wrap);
    if (rows.length > 6) historyBox.appendChild(ui.el('p', 'meta-note', 'Đang hiển thị 6 vòng gần nhất / ' + rows.length + ' vòng đã lưu trên máy này.'));
  }

  // js/modules/sim.js báo về đây khi hết vòng; kiểm tra hợp lệ và quyền ghi nằm ở api.saveSimResult.
  async function saveResult(result) {
    try {
      const saved = await api.saveSimResult(Object.assign({ userId: user.id }, result));
      ui.message(saveNote, 'success', 'Đã lưu vòng chơi ' + stamp(saved.at) + ': ' + saved.score + ' điểm, đúng ' +
        saved.correct + '/' + saved.roundSize + ' món, chính xác ' + saved.accuracy + '%.');
      if (window.GLShell && window.GLShell.toast) window.GLShell.toast('Đã lưu kết quả ' + saved.score + ' điểm.');
      await renderHistory();
      return saved;
    } catch (error) {
      ui.message(saveNote, 'error', error && error.message ? error.message : 'Không lưu được kết quả mô phỏng.');
      return null;
    }
  }

  async function load() {
    if (window.GLPageState) window.GLPageState.show('loading');
    if (tray) ui.loading(tray, 4);
    if (binsBox) ui.loading(binsBox, 3);
    if (historyBox) ui.loading(historyBox, 2, 'row');
    try {
      const setup = await api.getSimSetup();
      if (count) count.textContent = setup.items.length + ' món rác trong thư viện dữ liệu';
      if (stage) ui.busy(stage, false);
      window.GreenLessonSim.start({
        bins: setup.bins,
        items: setup.items,
        roundSize: setup.roundSize || 8,
        onFinish: saveResult,
      });
      await renderHistory();
      // sim.js dựng khay rác bất đồng bộ nên chờ khay có món rồi mới bật màn hình trạng thái.
      watchRound(setup.items.length);
    } catch (error) {
      if (window.GLPageState) window.GLPageState.show('error');
      if (tray) {
        ui.error(tray, error && error.message ? error.message : 'Không tải được dữ liệu mô phỏng.', load);
      }
      if (binsBox) ui.clear(binsBox);
      if (summary) summary.hidden = true;
    }
  }

  // js/modules/sim.js có callback onFinish từ Mốc 3 để lưu kết quả; trang vẫn theo dõi khối tổng kết
  // (#sim-summary hiện ra lúc finish()) để bật màn thành công và màn rỗng khi khay hết món.
  function watchRound(poolSize) {
    if (!tray || !window.MutationObserver) {
      if (!poolSize && window.GLPageState) window.GLPageState.show('empty');
      return;
    }
    let wasFilled = false;
    const observer = new MutationObserver(() => {
      const done = summary && !summary.hidden;
      if (done) {
        if (window.GLPageState) window.GLPageState.flash('success');
        wasFilled = false;
      } else if (wasFilled && !tray.children.length && poolSize) {
        if (window.GLPageState) window.GLPageState.show('empty');
        wasFilled = false;
      } else if (tray.children.length) {
        wasFilled = true;
        if (window.GLPageState) window.GLPageState.clear();
      }
    });
    observer.observe(tray, { childList: true });
    if (summary) observer.observe(summary, { attributes: true, attributeFilter: ['hidden'] });
    window.setTimeout(() => {
      if (!poolSize) {
        if (window.GLPageState) window.GLPageState.show('empty');
        return;
      }
      if (window.GLPageState) window.GLPageState.flash('success');
    }, 700);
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

  return { reload: load, saveResult: saveResult, refresh: renderHistory };
})();

window.GreenLessonSimPage = GreenLessonSimPage;
