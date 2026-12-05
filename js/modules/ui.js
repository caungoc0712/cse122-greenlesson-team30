// Tiện ích hiển thị trạng thái dùng chung cho các màn SV1: Đang tải / Rỗng / Lỗi / Thành công.
// Trang chủ (js/main.js) giữ bộ helper riêng vì nó đã chạy ổn; module này phục vụ các trang con.
const GreenLessonUI = (() => {
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function clear(container) {
    if (container) container.textContent = '';
    return container;
  }

  function busy(container, isBusy) {
    if (!container) return;
    if (isBusy) container.setAttribute('aria-busy', 'true');
    else container.removeAttribute('aria-busy');
  }

  // Skeleton đang tải: dùng lớp .skeleton-card + .sk đã định nghĩa trong css/style.css.
  function loading(container, count, variant) {
    const rows = Math.max(1, count || 3);
    const kind = variant || 'card';
    clear(container);
    busy(container, true);
    for (let i = 0; i < rows; i += 1) {
      const card = el('div', 'skeleton-card');
      card.setAttribute('role', 'status');
      card.setAttribute('aria-label', 'Đang tải dữ liệu');
      if (kind === 'row') {
        card.append(el('div', 'sk sk-line sk-w60'));
      } else {
        card.append(el('div', 'sk sk-line sk-w30'));
        card.append(el('div', 'sk sk-line'));
        card.append(el('div', 'sk sk-block'));
      }
      container.appendChild(card);
    }
  }

  // state: kind ∈ empty | error | success | locked
  function state(container, options) {
    const opts = options || {};
    clear(container);
    busy(container, false);
    const box = el('div', 'state state--' + (opts.kind || 'empty'));
    if (opts.icon) box.appendChild(el('p', 'state-icon', opts.icon));
    box.appendChild(el('p', 'state-title', opts.title || 'Chưa có dữ liệu'));
    if (opts.message) box.appendChild(el('p', 'state-text', opts.message));
    if (opts.actionLabel && typeof opts.onAction === 'function') {
      const button = el('button', 'btn btn-primary btn-sm', opts.actionLabel);
      button.type = 'button';
      button.addEventListener('click', () => opts.onAction(button));
      box.appendChild(button);
    }
    if (opts.link) {
      const a = el('a', 'btn btn-ghost btn-sm', opts.link.label);
      a.href = opts.link.href;
      box.appendChild(a);
    }
    container.appendChild(box);
    return container;
  }

  function empty(container, title, message, extra) {
    return state(container, Object.assign({ kind: 'empty', title: title || 'Chưa có nội dung', message: message }, extra || {}));
  }

  function error(container, message, onRetry) {
    return state(container, {
      kind: 'error',
      icon: '⚠️',
      title: 'Không tải được dữ liệu',
      message: message || 'Máy chủ dữ liệu không phản hồi. Hãy thử lại.',
      actionLabel: onRetry ? 'Thử lại' : '',
      onAction: onRetry,
    });
  }

  function success(container, title, message) {
    return state(container, { kind: 'success', icon: '✅', title: title, message: message });
  }

  // Gán/xóa lỗi cho ô nhập theo khuôn .field + .field-error của login.html.
  function setFieldError(input, message) {
    const field = input.closest('.field');
    if (!field) return;
    const help = field.querySelector('.field-error');
    if (message) {
      field.classList.add('has-error');
      input.setAttribute('aria-invalid', 'true');
      if (help) {
        help.textContent = message;
        input.setAttribute('aria-describedby', help.id || '');
      }
    } else {
      field.classList.remove('has-error');
      input.removeAttribute('aria-invalid');
      if (help) help.textContent = '';
    }
  }

  function resetForm(form) {
    Array.from(form.querySelectorAll('.field')).forEach((field) => field.classList.remove('has-error'));
    Array.from(form.querySelectorAll('.field-error')).forEach((node) => {
      node.textContent = '';
    });
  }

  function message(node, kind, text) {
    if (!node) return;
    node.textContent = text || '';
    node.className = 'form-message' + (kind ? ' is-' + kind : '');
    node.hidden = !text;
  }

  function debounce(fn, wait) {
    let timer = null;
    return function debounced() {
      const args = arguments;
      clearTimeout(timer);
      timer = setTimeout(() => fn.apply(null, args), wait || 220);
    };
  }

  return { el, clear, busy, loading, state, empty, error, success, setFieldError, resetForm, message, debounce };
})();

window.GreenLessonUI = GreenLessonUI;
