// Màn 19 – Quên mật khẩu: gửi liên kết giả lập, đếm ngược gửi lại, xác nhận mã.
(() => {
  const el = (id) => document.getElementById(id);
  const CODE = '123456';
  let seconds = 30;
  let timer = null;

  /* ----- bốn màn trạng thái cấp trang: loading / empty / error / success ----- */
  const DEMO_PIN = ['loading', 'empty', 'error', 'success'].indexOf(new URLSearchParams(window.location.search).get('state')) >= 0
    ? new URLSearchParams(window.location.search).get('state') : '';
  const stateBoxes = Array.prototype.slice.call(document.querySelectorAll('[data-page-state]'));
  const stateErrorText = el('fp-state-error');

  function showState(kind, detail) {
    stateBoxes.forEach(function (box) {
      box.hidden = box.getAttribute('data-page-state') !== (DEMO_PIN || kind);
    });
    if (kind === 'error' && stateErrorText && detail) stateErrorText.textContent = detail;
  }

  window.GLPageState = {
    show: showState,
    clear: function () { showState(''); },
    flash: function (kind, detail) {
      showState(kind, detail);
      setTimeout(function () { showState(''); }, 2500);
    },
  };

  stateBoxes.forEach(function (box) {
    const retry = box.querySelector('[data-state-retry]');
    if (retry) retry.addEventListener('click', function () { window.location.reload(); });
  });

  const demoState = new URLSearchParams(window.location.search).get('state');
  if (demoState && stateBoxes.some(function (box) { return box.getAttribute('data-page-state') === demoState; })) {
    showState(demoState);
  }

  function message(text, kind) {
    const box = el('fp-msg');
    box.textContent = text;
    box.className = 'form-message' + (kind ? ' is-' + kind : '');
    box.hidden = !text;
  }

  function countdown() {
    const btn = el('fp-resend');
    btn.disabled = true;
    timer = setInterval(function () {
      seconds -= 1;
      el('fp-count').textContent = String(seconds);
      if (seconds <= 0) {
        clearInterval(timer);
        btn.disabled = false;
        btn.textContent = 'Gửi lại liên kết';
      }
    }, 1000);
  }

  // Kho demo nằm ở assets/data/db.json, cộng thêm tài khoản tự đăng ký trong LocalStorage.
  function probeLocalUsers() {
    try {
      const extra = JSON.parse(localStorage.getItem('greenlesson-registered-users') || '[]');
      return Array.isArray(extra) ? extra : [];
    } catch (error) {
      throw new Error('Trình duyệt chặn bộ nhớ cục bộ nên hệ thống không đọc được danh sách tài khoản đã đăng ký trên máy này.');
    }
  }

  function lookupEmail() {
    if (!window.GreenLessonAPI || typeof window.GreenLessonAPI.allUsers !== 'function') {
      return Promise.reject(new Error('Tầng dữ liệu js/api.js chưa nạp nên không tra cứu được danh sách tài khoản demo.'));
    }
    return window.GreenLessonAPI.allUsers().then(function (users) {
      if (!Array.isArray(users)) throw new Error('Danh sách tài khoản trả về không đúng định dạng.');
      return users.concat(probeLocalUsers());
    });
  }

  function submitRequest(value) {
    const btn = el('fp-send');
    btn.disabled = true;
    btn.textContent = 'Đang gửi…';
    showState('loading');
    lookupEmail().then(function (users) {
      const hit = users.some(function (row) {
        return String(row.email || '').toLowerCase() === value;
      });
      btn.disabled = false;
      btn.textContent = 'Gửi liên kết đặt lại';
      if (!hit) {
        el('fp-form').hidden = false;
        message('', 'error');
        showState('empty');
        return;
      }
      el('fp-form').hidden = true;
      message('', 'success');
      el('sent-to').textContent = value;
      showState('success');
      GLShell.toast('Đã gửi liên kết đặt lại (demo).');
      countdown();
    }).catch(function (error) {
      btn.disabled = false;
      btn.textContent = 'Gửi liên kết đặt lại';
      message('', 'error');
      showState('error', error && error.message
        ? error.message
        : 'Không đọc được kho tài khoản demo ở assets/data/db.json.');
    });
  }

  el('fp-form').addEventListener('submit', function (event) {
    event.preventDefault();
    const mail = el('mail');
    const value = mail.value.trim().toLowerCase();
    const okDomain = /@(e\.tlu\.edu\.vn|gmail\.com)$/.test(value);
    if (!GLShell.fieldError(mail, el('err-mail'), !value ? 'Nhập email đăng nhập.' : (!okDomain ? 'Email phải là @e.tlu.edu.vn hoặc gmail.com.' : ''))) {
      message('', 'error');
      showState('');
      mail.focus();
      return;
    }
    submitRequest(value);
  });

  el('fp-resend').addEventListener('click', function () {
    seconds = 30;
    this.innerHTML = 'Gửi lại sau <span id="fp-count">30</span>s';
    clearInterval(timer);
    countdown();
    GLShell.toast('Đã gửi lại liên kết.');
  });

  el('fp-verify').addEventListener('click', function () {
    const code = el('fp-code');
    if (!GLShell.fieldError(code, el('err-code'), code.value.trim() === CODE ? '' : 'Mã không đúng. Thử ' + CODE + ' (demo).')) {
      code.focus();
      return;
    }
    showState('');
    el('fp-sent').hidden = true;
    message('Mã đúng. Liên kết đặt lại mật khẩu đã gửi tới email của bạn — mở email để tạo mật khẩu mới.', 'success');
    GLShell.toast('Xác minh thành công.');
  });
})();
