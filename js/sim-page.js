// Màn 8 · pages/student-recycle-sim.html — nạp thùng rác + món rác từ API rồi khởi động mô phỏng.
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

  async function load() {
    if (window.GLPageState) window.GLPageState.show('loading');
    if (tray) ui.loading(tray, 4);
    if (binsBox) ui.loading(binsBox, 3);
    try {
      const setup = await api.getSimSetup();
      if (count) count.textContent = setup.items.length + ' món rác trong thư viện dữ liệu';
      if (stage) ui.busy(stage, false);
      window.GreenLessonSim.start({ bins: setup.bins, items: setup.items, roundSize: 8 });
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

  // js/modules/sim.js không có callback báo kết thúc vòng, nên trang theo dõi khối tổng kết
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

  return { reload: load };
})();

window.GreenLessonSimPage = GreenLessonSimPage;
