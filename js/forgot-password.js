// Màn 19 – Quên mật khẩu: gửi liên kết giả lập, đếm ngược gửi lại, xác nhận mã.
(() => {
  const el = (id) => document.getElementById(id);
  const CODE = '123456';
  let seconds = 30;
  let timer = null;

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

  el('fp-form').addEventListener('submit', function (event) {
    event.preventDefault();
    const mail = el('mail');
    const value = mail.value.trim().toLowerCase();
    const okDomain = /@(e\.tlu\.edu\.vn|gmail\.com)$/.test(value);
    if (!GLShell.fieldError(mail, el('err-mail'), !value ? 'Nhập email đăng nhập.' : (!okDomain ? 'Email phải là @e.tlu.edu.vn hoặc gmail.com.' : ''))) {
      message('', 'error');
      mail.focus();
      return;
    }
    const btn = el('fp-send');
    btn.disabled = true;
    btn.textContent = 'Đang gửi…';
    setTimeout(function () {
      btn.disabled = false;
      btn.textContent = 'Gửi liên kết đặt lại';
      el('fp-form').hidden = true;
      el('fp-sent').hidden = false;
      el('sent-to').textContent = value;
      GLShell.toast('Đã gửi liên kết đặt lại (demo).');
      countdown();
    }, 900);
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
    el('fp-sent').hidden = true;
    message('Mã đúng. Liên kết đặt lại mật khẩu đã gửi tới email của bạn — mở email để tạo mật khẩu mới.', 'success');
    GLShell.toast('Xác minh thành công.');
  });
})();
