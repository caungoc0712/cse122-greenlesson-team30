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
    if (tray) ui.loading(tray, 4);
    if (binsBox) ui.loading(binsBox, 3);
    try {
      const setup = await api.getSimSetup();
      if (count) count.textContent = setup.items.length + ' món rác trong thư viện dữ liệu';
      if (stage) ui.busy(stage, false);
      window.GreenLessonSim.start({ bins: setup.bins, items: setup.items, roundSize: 8 });
    } catch (error) {
      if (tray) {
        ui.error(tray, error && error.message ? error.message : 'Không tải được dữ liệu mô phỏng.', load);
      }
      if (binsBox) ui.clear(binsBox);
      if (summary) summary.hidden = true;
    }
  }

  load();
  return { reload: load };
})();

window.GreenLessonSimPage = GreenLessonSimPage;
