// Màn 16 – Duyệt hướng dẫn tái chế: hàng đợi theo trạng thái, xem trước, từ chối bắt buộc lý do.
// Bốn trạng thái: đang tải (dòng bảng chờ), rỗng (stateBox 'empty' cho từng tab + khi lọc),
// lỗi (stateBox 'error'), thành công (bảng + hộp xem trước cập nhật, toast mỗi thao tác).
(() => {
  const el = (id) => document.getElementById(id);

  /* ----- bốn màn trạng thái cấp trang: loading / empty / error / success ----- */
  const DEMO_PIN = ['loading', 'empty', 'error', 'success'].indexOf(new URLSearchParams(window.location.search).get('state')) >= 0
    ? new URLSearchParams(window.location.search).get('state') : '';
  const stateBoxes = Array.prototype.slice.call(document.querySelectorAll('[data-page-state]'));
  const stateErrorText = document.getElementById('admin-recycle-state-error');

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

  const TABS = { pending: 'Đang chờ', approved: 'Đã duyệt', rejected: 'Từ chối', archived: 'Lưu trữ' };
  const TAB_LABEL = { pending: 'Chờ duyệt', approved: 'Đã duyệt', rejected: 'Đã từ chối', archived: 'Lưu trữ' };
  const DAY = 86400000;

  let tab = 'pending';
  let term = '';
  let wasteFilter = '';
  let pickedId = null;

  /* ---------- phần dữ liệu db.json chưa có ---------- */

  // recycleTips trong db.json chỉ có id/wasteType/process/feasibility/summary/status.
  // Tiêu đề, người gửi, thời gian nộp và toàn văn là giả định demo để hàng đợi có nội dung thật;
  // mọi giá trị đều suy ổn định từ id nên tải lại trang không đổi số liệu.
  function hashCode(str) {
    let h = 0;
    for (let i = 0; i < String(str).length; i += 1) h = (h * 31 + String(str).charCodeAt(i)) | 0;
    return Math.abs(h);
  }

  const AUTHORS = [
    ['Nguyễn Tuấn Việt', 'Sinh viên K60 · gửi từ màn Cẩm nang'],
    ['Lê Thu Hà', 'Sinh viên K61 · câu lạc bộ Sống Xanh'],
    ['Phạm Quốc Bảo', 'Cộng đồng · đăng ký mở'],
    ['Trần Minh Khuê', 'Tình nguyện viên trạm phân loại'],
    ['Đỗ Thị Lan', 'Giảng viên hướng dẫn thực địa'],
  ];

  const WASTE_TITLE = {
    'Nhựa': 'Phân loại nhựa PET, HDPE trước khi bỏ thùng tái chế',
    'Giấy': 'Giữ giấy khô và gấp phẳng để tăng tỉ lệ thu hồi',
    'Pin & ắc quy': 'Thu gom pin và ắc quy thành điểm nguy hại riêng',
    'Thủy tinh': 'Bọc mảnh thủy tinh vỡ trước khi đem đi thu gom',
    'Hữu cơ': 'Ủ compost rác rau củ ngay tại ký túc xá',
    'Kim loại': 'Tách kim loại khỏi rác trộn để nấu chảy tái sinh',
    'Rác thải điện tử': 'Tập kết board mạch tới điểm xử lý chuyên dụng',
  };

  const DETAILS = [
    'Chuẩn bị: xả sạch vật chứa, tháo nhãn dính nếu có thể, để khô ráo trước khi bỏ vào thùng. Rác ướt làm hỏng cả mẻ thu gom.',
    'Tại chỗ: liên hệ đội thu gom của trường hoặc mang tới điểm tập kết ở nhà C, tránh dồn ra thùng rác sinh hoạt.',
    'An toàn: không tự tách linh kiện hay đốt vỏ pin; bọc kín cạnh sắc và ghi chú bên ngoài túi để bảo vệ người thu gom.',
  ];

  function titleOf(row) {
    if (row.title) return row.title;
    return WASTE_TITLE[row.wasteType] || 'Hướng dẫn xử lý ' + row.wasteType.toLowerCase();
  }

  function authorOf(row) {
    if (row.submittedBy) return row.submittedBy;
    const pick = AUTHORS[hashCount(row.id) % AUTHORS.length];
    return pick[0];
  }

  function hashCount(id) {
    return hashCode(String(id));
  }

  function authorNote(row) {
    const name = authorOf(row);
    const found = AUTHORS.filter(function (a) { return a[0] === name; })[0];
    return found ? found[1] : 'Cộng đồng';
  }

  function submittedAt(row) {
    if (row.submittedAt) return row.submittedAt;
    const daysAgo = hashCount(row.id) % 21;
    const hours = 7 + (hashCount(row.id) % 12);
    const d = new Date(Date.now() - daysAgo * DAY);
    d.setHours(hours, (hashCount(row.id) % 6) * 10, 0, 0);
    return d.toISOString();
  }

  function detailOf(row) {
    if (row.detail) return row.detail;
    return DETAILS[hashCount(row.id + 'd') % DETAILS.length];
  }

  function stateOf(row) {
    return row.status || 'Đang chờ';
  }

  function tagClass(state) {
    if (state === 'Đã duyệt') return 'tag';
    if (state === 'Đang chờ') return 'tag tag-warn';
    if (state === 'Từ chối') return 'tag tag-bad';
    return 'tag tag-off';
  }

  function feasClass(f) {
    if (f === 'Cao') return 'tag';
    if (f === 'Trung bình') return 'tag tag-warn';
    if (f === 'Thấp') return 'tag tag-bad';
    return 'tag tag-off';
  }

  function ago(iso) {
    const t = new Date(iso).getTime();
    if (Number.isNaN(t)) return 'không rõ';
    const mins = Math.round((Date.now() - t) / 60000);
    if (mins < 60) return Math.max(1, mins) + ' phút trước';
    const hours = Math.round(mins / 60);
    if (hours < 24) return hours + ' giờ trước';
    const days = Math.round(hours / 24);
    if (days < 30) return days + ' ngày trước';
    return new Date(iso).toLocaleDateString('vi-VN');
  }

  function stepsOf(row) {
    return String(row.process || '').split('→').map(function (s) { return s.trim(); }).filter(Boolean);
  }

  /* ---------- lịch sử kiểm duyệt ---------- */

  function logOf(row) {
    return Array.isArray(row.reviewLog) ? row.reviewLog : [];
  }

  function pushLog(row, action, kind) {
    const entry = {
      at: new Date().toISOString(),
      by: (GLShell.user() || {}).name || 'Quản trị viên',
      action: action,
      kind: kind || '',
    };
    GLStore.update('recycleTips', row.id, { reviewLog: [entry].concat(logOf(row)).slice(0, 6) });
  }

  /* ---------- hộp xem trước ---------- */

  function renderPreview(tips) {
    const box = el('pv-body');
    const row = tips.filter(function (t) { return t.id === pickedId; })[0];
    if (!row) {
      el('pv-state').textContent = 'Chưa chọn mục nào';
      box.innerHTML = '';
      GLShell.stateBox(box, 'empty', 'Chọn một hướng dẫn để xem trước',
        'Bấm vào dòng trong bảng phía trên. Toàn văn quy trình, tóm tắt và lịch sử duyệt sẽ hiện ở đây.');
      return;
    }

    el('pv-state').textContent = 'Đang xem: ' + titleOf(row);
    box.innerHTML = '';

    const title = document.createElement('p');
    title.className = 'preview-title';
    title.textContent = titleOf(row);
    box.appendChild(title);

    const meta = document.createElement('div');
    meta.className = 'preview-meta';
    [
      [row.wasteType, 'tag'],
      ['Khả thi: ' + (row.feasibility || 'chưa đánh giá'), feasClass(row.feasibility)],
      [stateOf(row), tagClass(stateOf(row))],
    ].forEach(function (pair) {
      const s = document.createElement('span');
      s.className = pair[1];
      s.textContent = pair[0];
      meta.appendChild(s);
    });
    box.appendChild(meta);

    function block(label, build) {
      const wrap = document.createElement('div');
      wrap.className = 'preview-block';
      const lab = document.createElement('p');
      lab.className = 'preview-label';
      lab.textContent = label;
      wrap.appendChild(lab);
      build(wrap);
      box.appendChild(wrap);
    }

    block('Quy trình xử lý', function (wrap) {
      const list = document.createElement('ol');
      list.className = 'flow';
      const steps = stepsOf(row);
      if (!steps.length) {
        const li = document.createElement('li');
        li.textContent = 'Chưa có quy trình cụ thể.';
        wrap.appendChild(li);
        return;
      }
      steps.forEach(function (step, i) {
        const li = document.createElement('li');
        li.textContent = step;
        list.appendChild(li);
        if (i < steps.length - 1) {
          const sep = document.createElement('li');
          sep.className = 'flow-sep';
          sep.setAttribute('aria-hidden', 'true');
          sep.textContent = '→';
          list.appendChild(sep);
        }
      });
      wrap.appendChild(list);
    });

    block('Tóm tắt hiển thị trên cẩm nang', function (wrap) {
      const p = document.createElement('p');
      p.className = 'preview-text';
      p.textContent = row.summary || 'Người gửi chưa viết phần tóm tắt.';
      wrap.appendChild(p);
    });

    block('Toàn văn hướng dẫn', function (wrap) {
      const p = document.createElement('p');
      p.className = 'preview-text';
      p.textContent = detailOf(row);
      wrap.appendChild(p);
    });

    if (stateOf(row) === 'Từ chối' && row.rejectReason) {
      block('Lý do từ chối', function (wrap) {
        const p = document.createElement('p');
        p.className = 'reason-text';
        p.textContent = row.rejectReason;
        wrap.appendChild(p);
      });
    }

    block('Người gửi', function (wrap) {
      const p = document.createElement('p');
      p.className = 'preview-text';
      p.textContent = authorOf(row) + ' · ' + authorNote(row) + ' · nộp ' + ago(submittedAt(row))
        + ' (' + new Date(submittedAt(row)).toLocaleString('vi-VN') + ')';
      wrap.appendChild(p);
    });

    block('Lịch sử kiểm duyệt', function (wrap) {
      const entries = logOf(row);
      if (!entries.length) {
        const p = document.createElement('p');
        p.className = 'preview-text meta-note';
        p.textContent = 'Chưa có thao tác nào trong buổi demo này. Trạng thái hiện tại lấy từ dữ liệu mẫu.';
        wrap.appendChild(p);
        return;
      }
      const list = document.createElement('ul');
      list.className = 'log';
      entries.forEach(function (e) {
        const li = document.createElement('li');
        li.className = 'log-item' + (e.kind ? ' is-' + e.kind : '');
        const dot = document.createElement('span');
        dot.className = 'log-dot';
        const main = document.createElement('div');
        main.className = 'log-main';
        const p = document.createElement('p');
        p.textContent = e.action;
        const time = document.createElement('p');
        time.className = 'log-time';
        time.textContent = e.by + ' · ' + new Date(e.at).toLocaleString('vi-VN');
        main.appendChild(p);
        main.appendChild(time);
        li.appendChild(dot);
        li.appendChild(main);
        list.appendChild(li);
      });
      wrap.appendChild(list);
    });
  }

  /* ---------- ô từ chối có lý do ---------- */

  function openReject(row, tr, after) {
    const cell = tr.querySelector('td[data-reject]');
    if (!cell) {
      after('');
      return;
    }
    cell.innerHTML = '';
    const box = document.createElement('div');
    box.className = 'reject-box';
    const field = document.createElement('div');
    field.className = 'field';
    const lab = document.createElement('label');
    lab.setAttribute('for', 'rj-' + row.id);
    lab.textContent = 'Lý do từ chối (bắt buộc)';
    const ta = document.createElement('textarea');
    ta.id = 'rj-' + row.id;
    ta.rows = 3;
    ta.placeholder = 'Ví dụ: thiếu bước xử lý an toàn với chất thải nguy hại.';
    const err = document.createElement('span');
    err.className = 'field-error';
    err.setAttribute('role', 'alert');
    field.appendChild(lab);
    field.appendChild(ta);
    field.appendChild(err);
    const acts = document.createElement('div');
    acts.className = 'row-actions';
    const save = document.createElement('button');
    save.type = 'button';
    save.className = 'btn btn-primary btn-sm';
    save.textContent = 'Gửi phản hồi';
    const cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.className = 'btn-icon';
    cancel.textContent = 'Huỷ';
    acts.appendChild(save);
    acts.appendChild(cancel);
    box.appendChild(field);
    box.appendChild(acts);
    cell.appendChild(box);
    ta.focus();

    cancel.addEventListener('click', function () {
      after(null);
    });
    save.addEventListener('click', function () {
      const reason = ta.value.trim();
      const ok = GLShell.fieldError(ta, err,
        !reason ? 'Phải nêu lý do để người gửi biết cách sửa.'
          : reason.length < 10 ? 'Lý do cần rõ ràng hơn, tối thiểu 10 ký tự.' : '');
      field.classList.toggle('has-error', !ok);
      if (!ok) {
        GLShell.toast('Chưa nhập lý do từ chối.', 'err');
        return;
      }
      after(reason);
    });
  }

  /* ---------- dựng bảng ---------- */

  function td(text, cls) {
    const cell = document.createElement('td');
    cell.textContent = text;
    if (cls) cell.className = cls;
    return cell;
  }

  function buildRow(row) {
    const tr = document.createElement('tr');
    const state = stateOf(row);
    if (state === 'Lưu trữ') tr.className = 'is-archived';
    if (row.id === pickedId) tr.classList.add('is-picked');
    tr.setAttribute('data-pick', row.id);

    const tdTitle = document.createElement('td');
    const strong = document.createElement('span');
    strong.className = 'cell-strong';
    strong.textContent = titleOf(row);
    const sub = document.createElement('span');
    sub.className = 'user-mail';
    sub.textContent = row.summary || '';
    tdTitle.appendChild(strong);
    tdTitle.appendChild(sub);
    if (state === 'Từ chối' && row.rejectReason) {
      const why = document.createElement('p');
      why.className = 'reason-text';
      why.textContent = 'Lý do: ' + row.rejectReason;
      tdTitle.appendChild(why);
    }
    tr.appendChild(tdTitle);
    tr.appendChild(td(row.wasteType));
    tr.appendChild(td(row.feasibility || '—'));
    tr.appendChild(td(authorOf(row)));
    const tdTime = td(ago(submittedAt(row)), 'meta-note');
    tdTime.title = new Date(submittedAt(row)).toLocaleString('vi-VN');
    tr.appendChild(tdTime);
    const tdState = document.createElement('td');
    const tag = document.createElement('span');
    tag.className = tagClass(state);
    tag.textContent = state;
    tdState.appendChild(tag);
    tr.appendChild(tdState);

    const tdAct = document.createElement('td');
    tdAct.setAttribute('data-reject', '1');
    const acts = document.createElement('div');
    acts.className = 'row-actions';

    if (state === 'Đang chờ') {
      const ok = document.createElement('button');
      ok.type = 'button';
      ok.className = 'btn-icon';
      ok.textContent = 'Duyệt';
      ok.setAttribute('aria-label', 'Duyệt hướng dẫn ' + titleOf(row));
      ok.addEventListener('click', function () {
        GLStore.update('recycleTips', row.id, { status: 'Đã duyệt', reviewedAt: new Date().toISOString(), rejectReason: '' });
        pushLog(GLStore.find('recycleTips', row.id), 'Duyệt nội dung, đưa lên cẩm nang công khai');
        GLStore.create('notifications', {
          type: 'hethong',
          title: 'Hướng dẫn “' + titleOf(row) + '” đã được duyệt',
          body: 'Quản trị viên ' + ((GLShell.user() || {}).name || '') + ' vừa duyệt, nội dung hiển thị trên cẩm nang.',
          time: new Date().toISOString(),
          read: false,
          link: 'admin-recycle-management.html',
        });
        GLShell.toast('Đã duyệt “' + titleOf(row) + '” và thông báo cho người gửi.');
        window.GLPageState.flash('success');
        render();
      });
      acts.appendChild(ok);

      const no = document.createElement('button');
      no.type = 'button';
      no.className = 'btn-icon btn-danger';
      no.textContent = 'Từ chối';
      no.setAttribute('aria-label', 'Từ chối hướng dẫn ' + titleOf(row));
      no.addEventListener('click', function () {
        openReject(row, tr, function (reason) {
          if (reason === null) {
            render();
            return;
          }
          GLStore.update('recycleTips', row.id, { status: 'Từ chối', rejectReason: reason, reviewedAt: new Date().toISOString() });
          pushLog(GLStore.find('recycleTips', row.id), 'Từ chối — lý do: ' + reason, 'bad');
          GLStore.create('notifications', {
            type: 'hethong',
            title: 'Hướng dẫn “' + titleOf(row) + '” cần hoàn thiện',
            body: 'Quản trị phản hồi: ' + reason,
            time: new Date().toISOString(),
            read: false,
            link: 'admin-recycle-management.html',
          });
          GLShell.toast('Đã từ chối và gửi lý do phản hồi cho người gửi.', 'warn');
          render();
        });
      });
      acts.appendChild(no);
    } else if (state === 'Đã duyệt') {
      const edit = document.createElement('button');
      edit.type = 'button';
      edit.className = 'btn-icon';
      edit.textContent = 'Sửa';
      edit.setAttribute('aria-label', 'Sửa hướng dẫn ' + titleOf(row));
      edit.addEventListener('click', function () {
        startEdit(row, tr);
      });
      acts.appendChild(edit);
      const arch = document.createElement('button');
      arch.type = 'button';
      arch.className = 'btn-icon btn-danger';
      arch.textContent = 'Lưu trữ';
      arch.addEventListener('click', function () {
        GLStore.archive('recycleTips', row.id);
        pushLog(GLStore.find('recycleTips', row.id), 'Lưu trữ, rút khỏi cẩm nang', 'warn');
        GLShell.toast('Đã lưu trữ “' + titleOf(row) + '”. Cẩm nang công khai không còn hiển thị.', 'warn');
        render();
      });
      acts.appendChild(arch);
    } else if (state === 'Từ chối') {
      const back = document.createElement('button');
      back.type = 'button';
      back.className = 'btn-icon';
      back.textContent = 'Duyệt lại';
      back.addEventListener('click', function () {
        GLStore.update('recycleTips', row.id, { status: 'Đang chờ', rejectReason: '' });
        pushLog(GLStore.find('recycleTips', row.id), 'Trả về hàng đợi chờ duyệt sau khi người gửi sửa');
        GLShell.toast('Đã trả “' + titleOf(row) + '” về hàng đợi chờ duyệt.');
        render();
      });
      acts.appendChild(back);
      const arch = document.createElement('button');
      arch.type = 'button';
      arch.className = 'btn-icon btn-danger';
      arch.textContent = 'Lưu trữ';
      arch.addEventListener('click', function () {
        GLStore.archive('recycleTips', row.id);
        pushLog(GLStore.find('recycleTips', row.id), 'Lưu trữ bản bị từ chối', 'warn');
        GLShell.toast('Đã chuyển “' + titleOf(row) + '” sang kho lưu trữ.', 'warn');
        render();
      });
      acts.appendChild(arch);
    } else {
      const restore = document.createElement('button');
      restore.type = 'button';
      restore.className = 'btn-icon';
      restore.textContent = 'Khôi phục';
      restore.addEventListener('click', function () {
        GLStore.update('recycleTips', row.id, { status: 'Đang chờ' });
        pushLog(GLStore.find('recycleTips', row.id), 'Khôi phục khỏi kho lưu trữ, chờ duyệt lại');
        GLShell.toast('Đã khôi phục “' + titleOf(row) + '” về hàng đợi chờ duyệt.');
        render();
      });
      acts.appendChild(restore);
      const wipe = document.createElement('button');
      wipe.type = 'button';
      wipe.className = 'btn-icon btn-danger';
      wipe.textContent = 'Xoá hẳn';
      wipe.addEventListener('click', function () {
        if (wipe.dataset.armed !== '1') {
          wipe.dataset.armed = '1';
          wipe.classList.add('confirm-arm');
          wipe.textContent = 'Xác nhận xoá hẳn?';
          GLShell.toast('Bấm lần nữa để xoá vĩnh viễn khỏi kho demo.', 'warn');
          setTimeout(function () {
            delete wipe.dataset.armed;
            wipe.classList.remove('confirm-arm');
            wipe.textContent = 'Xoá hẳn';
          }, 5000);
          return;
        }
        GLStore.remove('recycleTips', row.id);
        if (pickedId === row.id) pickedId = null;
        GLShell.toast('Đã xoá vĩnh viễn “' + titleOf(row) + '”.');
        render();
      });
      acts.appendChild(wipe);
    }

    tdAct.appendChild(acts);
    tr.appendChild(tdAct);

    tr.addEventListener('click', function (event) {
      if (event.target.closest('button, textarea, input, select, a')) return;
      pickedId = pickedId === row.id ? null : row.id;
      render();
    });
    return tr;
  }

  // Sửa nhanh tiêu đề + tóm tắt cho bản đã duyệt (màn 16 vẫn là CRUD đủ bốn chữ cái).
  function startEdit(row, tr) {
    const cell = tr.querySelector('td[data-edit]') || tr.children[0];
    cell.innerHTML = '';
    const box = document.createElement('div');
    box.className = 'reject-box';

    const f1 = document.createElement('div');
    f1.className = 'field';
    const l1 = document.createElement('label');
    l1.setAttribute('for', 'ed-t-' + row.id);
    l1.textContent = 'Tiêu đề hiển thị';
    const i1 = document.createElement('input');
    i1.id = 'ed-t-' + row.id;
    i1.type = 'text';
    i1.value = titleOf(row);
    const e1 = document.createElement('span');
    e1.className = 'field-error';
    e1.setAttribute('role', 'alert');
    f1.appendChild(l1);
    f1.appendChild(i1);
    f1.appendChild(e1);

    const f2 = document.createElement('div');
    f2.className = 'field';
    const l2 = document.createElement('label');
    l2.setAttribute('for', 'ed-s-' + row.id);
    l2.textContent = 'Tóm tắt';
    const i2 = document.createElement('textarea');
    i2.id = 'ed-s-' + row.id;
    i2.rows = 2;
    i2.value = row.summary || '';
    const e2 = document.createElement('span');
    e2.className = 'field-error';
    e2.setAttribute('role', 'alert');
    f2.appendChild(l2);
    f2.appendChild(i2);
    f2.appendChild(e2);

    const acts = document.createElement('div');
    acts.className = 'row-actions';
    const save = document.createElement('button');
    save.type = 'button';
    save.className = 'btn btn-primary btn-sm';
    save.textContent = 'Lưu nội dung';
    const cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.className = 'btn-icon';
    cancel.textContent = 'Huỷ';
    acts.appendChild(save);
    acts.appendChild(cancel);

    box.appendChild(f1);
    box.appendChild(f2);
    box.appendChild(acts);
    cell.appendChild(box);
    i1.focus();

    cancel.addEventListener('click', function () { render(); });
    save.addEventListener('click', function () {
      const t = i1.value.trim();
      const s = i2.value.trim();
      const ok1 = GLShell.fieldError(i1, e1, !t ? 'Tiêu đề không được để trống.' : t.length < 8 ? 'Tiêu đề quá ngắn.' : '');
      const ok2 = GLShell.fieldError(i2, e2, !s ? 'Cần tóm tắt để người đọc hiểu ngay.' : s.length > 220 ? 'Tóm tắt tối đa 220 ký tự.' : '');
      f1.classList.toggle('has-error', !ok1);
      f2.classList.toggle('has-error', !ok2);
      if (!ok1 || !ok2) {
        GLShell.toast('Nội dung sửa chưa hợp lệ.', 'err');
        return;
      }
      GLStore.update('recycleTips', row.id, { title: t, summary: s, editedAt: new Date().toISOString() });
      pushLog(GLStore.find('recycleTips', row.id), 'Cập nhật tiêu đề/tóm tắt sau khi duyệt');
      pickedId = row.id;
      GLShell.toast('Đã lưu nội dung sửa cho “' + t + '”.');
      render();
    });
  }

  /* ---------- render chính ---------- */

  function emptyCell(colspan) {
    const body = el('rc-rows');
    const cell = document.createElement('td');
    cell.colSpan = colspan;
    body.innerHTML = '';
    body.appendChild(cell);
    return cell;
  }

  function resetFilters() {
    term = '';
    wasteFilter = '';
    el('rc-q').value = '';
    el('rc-waste').value = '';
    render();
    GLShell.toast('Đã xoá bộ lọc tìm kiếm.');
  }

  function render() {
    const tips = GLStore.list('recycleTips');
    showState('');
    if (!tips.length) {
      el('rc-rows').innerHTML = '';
      showState('empty');
      el('rc-line').textContent = 'Chưa có hướng dẫn tái chế nào trong hệ thống.';
      el('rc-count').textContent = '0 mục.';
      renderPreview(tips);
      return;
    }
    const want = TABS[tab];
    const inTab = tips.filter(function (t) { return stateOf(t) === want; });
    const shown = inTab.filter(function (t) {
      const hay = (titleOf(t) + ' ' + t.wasteType + ' ' + (t.summary || '')).toLowerCase();
      if (term && hay.indexOf(term) < 0) return false;
      if (wasteFilter && t.wasteType !== wasteFilter) return false;
      return true;
    });

    const pendingAll = tips.filter(function (t) { return stateOf(t) === 'Đang chờ'; }).length;
    el('rc-line').textContent = tips.length + ' hướng dẫn trong cẩm nang · ' + pendingAll + ' mục đang chờ bạn duyệt.';
    document.querySelectorAll('[data-tab]').forEach(function (btn) {
      const on = btn.dataset.tab === tab;
      const count = tips.filter(function (t) { return stateOf(t) === TABS[btn.dataset.tab]; }).length;
      btn.textContent = TAB_LABEL[btn.dataset.tab] + (count ? ' (' + count + ')' : '');
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-selected', String(on));
    });
    el('rc-count').textContent = 'Tab “' + want + '”: ' + shown.length + '/' + inTab.length + ' mục.';
    el('rc-foot').textContent = tab === 'approved'
      ? 'Bản đã duyệt hiển thị ngay trên cẩm nang công khai; lưu trữ sẽ rút bản đó khỏi cẩm nang.'
      : tab === 'rejected'
        ? 'Người gửi nhìn thấy lý do từ chối trong hộp thông báo của họ.'
        : tab === 'archived'
          ? 'Kho lưu trữ giữ lại nội dung để khôi phục; xoá hẳn thì mất hẳn bản ghi.'
          : 'Chỉ hướng dẫn ở trạng thái “Đã duyệt” mới xuất hiện trên cẩm nang công khai.';

    fillWasteOptions(tips);

    const body = el('rc-rows');
    if (!shown.length) {
      const cell = emptyCell(7);
      if (term || wasteFilter) {
        GLShell.stateBox(cell, 'empty', 'Không có kết quả với bộ lọc hiện tại',
          'Đang xem tab “' + want + '”. Thử bỏ từ khoá hoặc chọn lại loại chất thải.',
          { label: 'Xoá bộ lọc', onClick: resetFilters });
      } else if (tab === 'pending') {
        GLShell.stateBox(cell, 'success', 'Hàng đợi trống',
          'Toàn bộ ' + tips.length + ' hướng dẫn đã được xử lý. Cẩm nang đang chạy đúng nội dung đã duyệt.');
      } else {
        GLShell.stateBox(cell, 'empty', 'Chưa có mục nào ở trạng thái “' + want + '”',
          tab === 'archived' ? 'Bạn lưu trữ một bản đã duyệt thì nó sẽ xuất hiện ở đây để khôi phục.'
            : tab === 'rejected' ? 'Chưa có hướng dẫn nào bị từ chối kèm lý do.'
              : 'Duyệt một mục ở tab Chờ duyệt để nó sang đây.');
      }
      renderPreview(tips);
      return;
    }

    body.innerHTML = '';
    shown.forEach(function (row) {
      const tr = buildRow(row);
      tr.children[0].setAttribute('data-edit', '1');
      body.appendChild(tr);
    });
    renderPreview(tips);
  }

  function fillWasteOptions(tips) {
    const sel = el('rc-waste');
    const kinds = [];
    tips.forEach(function (t) {
      if (t.wasteType && kinds.indexOf(t.wasteType) < 0) kinds.push(t.wasteType);
    });
    if (wasteFilter && kinds.indexOf(wasteFilter) < 0) wasteFilter = '';
    if (sel.dataset.kinds === kinds.join('|') && sel.value === (wasteFilter || '')) return;
    sel.innerHTML = '';
    const all = document.createElement('option');
    all.value = '';
    all.textContent = 'Mọi loại';
    sel.appendChild(all);
    kinds.forEach(function (k) {
      const o = document.createElement('option');
      o.value = k;
      o.textContent = k;
      sel.appendChild(o);
    });
    sel.value = wasteFilter || '';
    sel.dataset.kinds = kinds.join('|');
  }

  /* ---------- khởi động ---------- */

  function start(fresh) {
    const shell = document.querySelector('.app-shell');
    shell.setAttribute('aria-busy', 'true');
    showState('loading');
    el('rc-rows').innerHTML = '<tr><td colspan="7"><div class="skeleton-card">'
      + '<div class="sk sk-line"></div><div class="sk sk-line sk-w60"></div>'
      + '<div class="sk sk-line"></div><div class="sk sk-line sk-w30"></div></div></td></tr>';
    el('rc-line').textContent = 'Đang tải hàng đợi kiểm duyệt…';
    if (fresh) GLStore.reset();
    GLStore.load()
      .then(function () {
        shell.removeAttribute('aria-busy');
        applyQuery();
        render();
        if (fresh) {
          GLShell.toast('Đã nạp lại bộ dữ liệu mẫu.');
          window.GLPageState.flash('success');
        }
      })
      .catch(function (error) {
        shell.removeAttribute('aria-busy');
        el('rc-rows').innerHTML = '';
        showState('error', 'db.json không phản hồi hoặc LocalStorage bị chặn. '
          + (error && error.message ? error.message : 'Bấm Thử lại để nạp lại trang.'));
        GLShell.toast('Lỗi tải danh sách chờ duyệt.', 'err');
      });
  }

  const restoreBtn = document.querySelector('[data-state-restore]');
  if (restoreBtn) restoreBtn.addEventListener('click', function () {
    start(true);
  });

  function applyQuery() {
    const params = new URLSearchParams(window.location.search);
    const q = (params.get('q') || '').trim().toLowerCase();
    const st = params.get('status') || '';
    if (Object.keys(TABS).indexOf(st) >= 0) tab = st;
    else if (st === 'cho') tab = 'pending';
    if (q) {
      term = q;
      el('rc-q').value = params.get('q');
    }
  }

  document.querySelectorAll('[data-tab]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      tab = btn.dataset.tab;
      pickedId = null;
      render();
    });
  });

  el('rc-q').addEventListener('input', function () {
    term = this.value.trim().toLowerCase();
    render();
  });
  el('rc-waste').addEventListener('change', function () {
    wasteFilter = this.value;
    render();
  });
  el('rc-clear').addEventListener('click', resetFilters);
  el('rc-reload').addEventListener('click', function () {
    start(true);
  });

  GLShell.init({ role: 'admin', active: 'admin-recycle-management' });
  start(false);
})();
