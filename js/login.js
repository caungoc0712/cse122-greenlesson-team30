const GreenLessonLogin = (() => {
  const SESSION_KEY = 'greenlesson-session';
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  // Chỉ nhận tên trang trong thư mục pages/ — chặn open redirect qua ?next=https://…
  const NEXT_RE = /^[\w-]+\.html(?:\?[\w%=&#.,-]+)?$/;

  function nextTarget() {
    const raw = new URLSearchParams(location.search).get('next') || '';
    return NEXT_RE.test(raw) ? raw : '';
  }

  const form = document.getElementById('login-form');
  if (!form) return;

  const email = document.getElementById('email');
  const password = document.getElementById('password');
  const emailError = document.getElementById('email-error');
  const passwordError = document.getElementById('password-error');
  const message = document.getElementById('form-message');
  const submit = document.getElementById('login-submit');
  const toggle = document.getElementById('toggle-password');

  function setError(input, errorEl, text) {
    errorEl.textContent = text;
    input.closest('.field').classList.toggle('has-error', Boolean(text));
    input.setAttribute('aria-invalid', String(Boolean(text)));
  }

  function clearMessage() {
    message.hidden = true;
    message.textContent = '';
    message.className = 'form-message';
  }

  function showMessage(text, type) {
    message.hidden = false;
    message.textContent = text;
    message.className = 'form-message is-' + type;
  }

  function setLoading(loading) {
    submit.disabled = loading;
    submit.setAttribute('aria-busy', String(loading));
    submit.textContent = loading ? 'Đang kiểm tra…' : 'Đăng nhập';
  }

  toggle.addEventListener('click', () => {
    const showing = password.type === 'text';
    password.type = showing ? 'password' : 'text';
    toggle.textContent = showing ? 'Hiện' : 'Ẩn';
    toggle.setAttribute('aria-pressed', String(!showing));
    password.focus();
  });

  email.addEventListener('input', () => setError(email, emailError, ''));
  password.addEventListener('input', () => setError(password, passwordError, ''));

  const prefill = sessionStorage.getItem('greenlesson-prefill-email');
  if (prefill) {
    email.value = prefill;
    sessionStorage.removeItem('greenlesson-prefill-email');
    showMessage('Tài khoản đã tạo. Nhập mật khẩu để đăng nhập.', 'success');
    password.focus();
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearMessage();
    setError(email, emailError, '');
    setError(password, passwordError, '');

    const emailValue = email.value.trim();
    const passwordValue = password.value;
    let valid = true;

    if (!emailValue) {
      setError(email, emailError, 'Nhập email đăng nhập.');
      valid = false;
    } else if (!EMAIL_RE.test(emailValue)) {
      setError(email, emailError, 'Email chưa đúng định dạng, ví dụ ten@e.tlu.edu.vn.');
      valid = false;
    }

    if (passwordValue.length < 6) {
      setError(password, passwordError, 'Mật khẩu cần ít nhất 6 ký tự.');
      valid = false;
    }

    if (!valid) {
      (emailError.textContent ? email : password).focus();
      return;
    }

    setLoading(true);
    try {
      const user = await window.GreenLessonAPI.login(emailValue, passwordValue);
      localStorage.setItem(SESSION_KEY, JSON.stringify({ ...user, loggedInAt: new Date().toISOString() }));
      const target = nextTarget();
      submit.textContent = 'Đăng nhập thành công';
      showMessage(target
        ? 'Xin chào ' + user.name + ', đang mở trang ' + target.split('?')[0].replace('.html', '') + '…'
        : 'Xin chào ' + user.name + ', đang chuyển về trang chủ…', 'success');
      window.setTimeout(() => {
        window.location.href = target || '../index.html';
      }, 900);
    } catch (error) {
      showMessage(error && error.message ? error.message : 'Không đăng nhập được. Kiểm tra kết nối rồi thử lại.', 'error');
      setLoading(false);
      password.focus();
    }
  });
})();