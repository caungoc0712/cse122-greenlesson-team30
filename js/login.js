const GreenLessonLogin = (() => {
  const SESSION_KEY = 'greenlesson-session';
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const ROLE_LABEL = { student: 'Sinh viên', teacher: 'Giảng viên', admin: 'Quản trị viên' };
  // Vào thẳng bảng điều của vai trò vừa đăng nhập thay vì trang chủ công khai.
  const DASH = { student: 'student-dashboard.html', teacher: 'teacher-dashboard.html', admin: 'admin-dashboard.html' };

  const form = document.getElementById('login-form');
  if (!form) return;

  const email = document.getElementById('email');
  const password = document.getElementById('password');
  const emailError = document.getElementById('email-error');
  const passwordError = document.getElementById('password-error');
  const message = document.getElementById('form-message');
  const submit = document.getElementById('login-submit');
  const toggle = document.getElementById('toggle-password');
  const roleStep = document.getElementById('role-step');
  const credStep = document.getElementById('cred-step');
  const roleChip = document.getElementById('role-chip');
  const roleChipLabel = document.getElementById('role-chip-label');
  const changeRole = document.getElementById('change-role');

  let selectedRole = null;
  let adminEmails = [];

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

  function pickRole(role) {
    selectedRole = role;
    if (roleChip) roleChip.dataset.role = role;
    if (roleChipLabel) roleChipLabel.textContent = ROLE_LABEL[role] || role;
    if (roleStep) roleStep.hidden = true;
    if (credStep) credStep.hidden = false;
    (email.value ? password : email).focus();
  }

  function backToRoleStep() {
    selectedRole = null;
    if (credStep) credStep.hidden = true;
    if (roleStep) roleStep.hidden = false;
    clearMessage();
    const first = document.querySelector('.role-opt');
    if (first) first.focus();
  }

  document.querySelectorAll('.role-opt').forEach((btn) => {
    btn.addEventListener('click', () => pickRole(btn.dataset.role));
  });
  if (changeRole) changeRole.addEventListener('click', backToRoleStep);

  // Khu quản trị không có nút trên trang đăng nhập: chỉ mở khi gõ đúng email thuộc nhóm admin trong db.json.
  fetch('../assets/data/db.json', { cache: 'no-store' })
    .then((res) => (res.ok ? res.json() : null))
    .then((db) => {
      adminEmails = ((db && db.users) || [])
        .filter((user) => user.role === 'admin')
        .map((user) => String(user.email).toLowerCase());
    })
    .catch(() => {
      adminEmails = [];
    });

  email.addEventListener('input', () => {
    setError(email, emailError, '');
    const typed = email.value.trim().toLowerCase();
    if (selectedRole && selectedRole !== 'admin' && adminEmails.indexOf(typed) >= 0) {
      pickRole('admin');
      showMessage('Email này có quyền Quản trị viên — đã chuyển sang khu quản trị.', 'success');
    }
  });
  password.addEventListener('input', () => setError(password, passwordError, ''));

  const prefill = sessionStorage.getItem('greenlesson-prefill-email');
  if (prefill) {
    email.value = prefill;
    sessionStorage.removeItem('greenlesson-prefill-email');
    pickRole('student');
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
      if (selectedRole && user.role !== selectedRole) {
        if (adminEmails.indexOf(emailValue.toLowerCase()) >= 0) {
          pickRole('admin');
          showMessage('Email này có quyền Quản trị viên — bấm "Đăng nhập" lần nữa để vào.', 'success');
        } else {
          showMessage(
            'Email này là tài khoản ' + (ROLE_LABEL[user.role] || user.role) + '. Bấm "Đổi vai trò" để chọn đúng trước khi đăng nhập.',
            'error',
          );
        }
        setLoading(false);
        return;
      }
      localStorage.setItem(SESSION_KEY, JSON.stringify({ ...user, loggedInAt: new Date().toISOString() }));
      submit.textContent = 'Đăng nhập thành công';
      showMessage('Xin chào ' + user.name + ', đang chuyển về trang dành cho bạn…', 'success');
      const next = new URLSearchParams(window.location.search).get('next') || '';
      const target = /^[\w-]+\.html$/.test(next) ? next : (DASH[user.role] || '../index.html');
      window.setTimeout(() => {
        window.location.href = target;
      }, 900);
    } catch (error) {
      showMessage(error && error.message ? error.message : 'Không đăng nhập được. Kiểm tra kết nối rồi thử lại.', 'error');
      setLoading(false);
      password.focus();
    }
  });
})();