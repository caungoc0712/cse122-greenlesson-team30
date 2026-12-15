const GreenLessonRegister = (() => {
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const PREFILL_KEY = 'greenlesson-prefill-email';

  const form = document.getElementById('register-form');
  if (!form) return;

  const name = document.getElementById('name');
  const email = document.getElementById('email');
  const password = document.getElementById('password');
  const confirm = document.getElementById('confirm');
  const nameError = document.getElementById('name-error');
  const emailError = document.getElementById('email-error');
  const passwordError = document.getElementById('password-error');
  const confirmError = document.getElementById('confirm-error');
  const message = document.getElementById('form-message');
  const submit = document.getElementById('register-submit');
  const toggle = document.getElementById('toggle-password');
  const strengthFill = document.getElementById('strength-fill');
  const strengthText = document.getElementById('strength-text');

  /* ----- bốn màn trạng thái cấp trang: loading / empty / error / success ----- */
  const DEMO_PIN = ['loading', 'empty', 'error', 'success'].indexOf(new URLSearchParams(window.location.search).get('state')) >= 0
    ? new URLSearchParams(window.location.search).get('state') : '';
  const stateBoxes = Array.prototype.slice.call(document.querySelectorAll('[data-page-state]'));
  const stateErrorText = document.getElementById('register-state-error');

  function showState(kind, detail) {
    stateBoxes.forEach((box) => {
      box.hidden = box.getAttribute('data-page-state') !== (DEMO_PIN || kind);
    });
    if (kind === 'error' && stateErrorText && detail) stateErrorText.textContent = detail;
  }

  window.GLPageState = {
    show: showState,
    clear: () => showState(''),
    flash(kind, detail) {
      showState(kind, detail);
      setTimeout(() => showState(''), 4000);
    },
  };

  stateBoxes.forEach((box) => {
    const retry = box.querySelector('[data-state-retry]');
    if (retry) retry.addEventListener('click', () => window.location.reload());
  });

  const demoState = new URLSearchParams(window.location.search).get('state');
  if (demoState && stateBoxes.some((box) => box.getAttribute('data-page-state') === demoState)) {
    showState(demoState);
  }

  fetch('../assets/data/db.json', { cache: 'no-store' })
    .then((res) => (res.ok ? res.json() : null))
    .then((db) => {
      if (!((db && db.users) || []).length) showState('empty');
    })
    .catch(() => {
      showState('error', 'Trang không đọc được kho tài khoản demo ở assets/data/db.json.');
    });

  function setError(input, errorEl, text) {
    errorEl.textContent = text;
    input.closest('.field').classList.toggle('has-error', Boolean(text));
    input.setAttribute('aria-invalid', String(Boolean(text)));
  }

  function clearMessage() {
    message.hidden = true;
    message.textContent = '';
    message.className = 'form-message';
    showState('');
  }

  function showMessage(text, type) {
    message.hidden = false;
    message.textContent = text;
    message.className = 'form-message is-' + type;
    message.scrollIntoView({ block: 'nearest' });
  }

  function setLoading(loading) {
    submit.disabled = loading;
    submit.setAttribute('aria-busy', String(loading));
    submit.textContent = loading ? 'Đang tạo tài khoản…' : 'Tạo tài khoản';
    if (loading) showState('loading');
  }

  function passwordScore(value) {
    if (!value) return 0;
    let score = 1;
    if (value.length >= 6) score++;
    if (value.length >= 10) score++;
    if (/[a-zA-Z]/.test(value) && /\d/.test(value)) score++;
    if (/[^a-zA-Z0-9]/.test(value)) score++;
    return score;
  }

  function updateStrength() {
    const value = password.value;
    const score = passwordScore(value);
    let level = 'weak';
    let label = 'Yếu';
    if (!value) {
      level = 'empty';
      label = 'chưa nhập';
    } else if (score >= 4) {
      level = 'strong';
      label = 'Mạnh';
    } else if (score >= 3) {
      level = 'medium';
      label = 'Trung bình';
    }
    strengthFill.className = 'strength-fill' + (level === 'empty' ? '' : ' is-' + level);
    strengthFill.style.width = level === 'empty' ? '0' : score >= 4 ? '100%' : score >= 3 ? '66%' : '33%';
    strengthText.textContent = 'Độ mạnh: ' + label;
  }

  function validatePassword(value) {
    if (!value) return 'Nhập mật khẩu.';
    if (value.length < 6) return 'Mật khẩu cần ít nhất 6 ký tự.';
    if (!/[a-zA-Z]/.test(value) || !/\d/.test(value)) return 'Mật khẩu cần có cả chữ và số.';
    return '';
  }

  toggle.addEventListener('click', () => {
    const showing = password.type === 'text';
    password.type = showing ? 'password' : 'text';
    toggle.textContent = showing ? 'Hiện' : 'Ẩn';
    toggle.setAttribute('aria-pressed', String(!showing));
    password.focus();
  });

  name.addEventListener('input', () => setError(name, nameError, ''));
  email.addEventListener('input', () => setError(email, emailError, ''));
  password.addEventListener('input', () => {
    setError(password, passwordError, '');
    updateStrength();
  });
  confirm.addEventListener('input', () => setError(confirm, confirmError, ''));

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearMessage();
    setError(name, nameError, '');
    setError(email, emailError, '');
    setError(password, passwordError, '');
    setError(confirm, confirmError, '');

    const nameValue = name.value.trim();
    const emailValue = email.value.trim();
    const passwordValue = password.value;
    let firstInvalid = null;

    if (nameValue.length < 2) {
      setError(name, nameError, 'Nhập họ và tên (ít nhất 2 ký tự).');
      firstInvalid = firstInvalid || name;
    }
    if (!emailValue) {
      setError(email, emailError, 'Nhập email đăng nhập.');
      firstInvalid = firstInvalid || email;
    } else if (!EMAIL_RE.test(emailValue)) {
      setError(email, emailError, 'Email chưa đúng định dạng, ví dụ ten@e.tlu.edu.vn.');
      firstInvalid = firstInvalid || email;
    }
    const passwordProblem = validatePassword(passwordValue);
    if (passwordProblem) {
      setError(password, passwordError, passwordProblem);
      firstInvalid = firstInvalid || password;
    }
    if (!confirm.value) {
      setError(confirm, confirmError, 'Nhập lại mật khẩu.');
      firstInvalid = firstInvalid || confirm;
    } else if (confirm.value !== passwordValue) {
      setError(confirm, confirmError, 'Mật khẩu nhập lại chưa khớp.');
      firstInvalid = firstInvalid || confirm;
    }

    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }

    setLoading(true);
    try {
      const user = await window.GreenLessonAPI.register({ name: nameValue, email: emailValue });
      sessionStorage.setItem(PREFILL_KEY, user.email);
      submit.textContent = 'Tạo tài khoản thành công';
      showMessage('Đã tạo tài khoản cho ' + user.name + '. Đang chuyển tới trang đăng nhập…', 'success');
      showState('success');
      window.setTimeout(() => {
        window.location.href = 'login.html';
      }, 1200);
    } catch (error) {
      const reason = error && error.message ? error.message : 'Không tạo được tài khoản. Kiểm tra kết nối rồi thử lại.';
      showMessage(reason, 'error');
      setLoading(false);
      showState('error', reason);
      email.focus();
    }
  });
})();