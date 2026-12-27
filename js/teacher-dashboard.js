// Màn 09 – Bảng điều giảng viên: KPI tính thật từ GLStore, bảng chờ chấm, tiến độ lớp, biểu đồ SVG thuần.
(() => {
  const el = (id) => document.getElementById(id);

  // Dữ liệu mồi cho bài nộp chưa có nội dung/lời giải (db.json chỉ lưu id + điểm).
  const SEED_ANSWERS = {
    sub1: [
      'Trạm Hà Nội ba ngày gần nhất: AQI 128 / 140 / 121, PM2.5 tương ứng 35 / 41 / 33 µg/m³.',
      'Cả ba ngày đều nằm ở mức Kém (101–150), riêng ngày 2 sát ngưỡng Xấu vì có gió nhẹ về đêm.',
      'Đề xuất: dời giờ thể dục ngoài trời sang 10–11h và treo bảng AQI ở cổng trường.',
    ],
    sub2: [
      'Mình chọn nhóm thực phẩm thừa ở ký túc xá, khối lượng ước tính 12 kg mỗi ngày.',
      'Quy trình: phân loại tại bồn rửa → thu gom túi kín → ủ compost tầng 1 → bón cây khuôn viên.',
      'Lợi ích: giảm khoảng 30% khối lượng rác đem chôn. Rủi ro: mùi nếu xe thu gom thưa lịch.',
    ],
  };

  const LESSON_STATUS_TAG = {
    'Đã xuất bản': 'tag',
    'Nháp': 'tag tag-warn',
    'Lưu trữ': 'tag tag-off',
  };

  function fmtDate(iso) {
    if (!iso) return 'chưa rõ';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso);
    return d.toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  }

  function escapeHtml(text) {
    return String(text == null ? '' : text)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function studentName(userId) {
    const u = GLStore.find('users', userId);
    return u ? u.name : 'Sinh viên ' + String(userId || '').toUpperCase();
  }

  function exerciseTitle(exerciseId) {
    const full = GLStore.find('exercisesFull', exerciseId);
    if (full) return full.title;
    const short = GLStore.find('exercises', exerciseId);
    return short ? short.title : 'Bài tập ' + String(exerciseId || '');
  }

  function exerciseSteps(exerciseId) {
    const full = GLStore.find('exercisesFull', exerciseId);
    return (full && Array.isArray(full.steps)) ? full.steps : [];
  }

  /* ---------- dữ liệu ---------- */

  function lessonsAll() {
    const merged = GLStore.list('lessonsFull').slice();
    GLStore.list('lessons').forEach(function (row) {
      if (!merged.some((full) => full.id === row.id)) merged.push(row);
    });
    return merged;
  }

  function stationsAll() {
    const cfg = GLStore.list('stationConfig');
    const rows = GLStore.list('sensors').map(function (sensor) {
      return Object.assign({}, sensor, cfg[sensor.id] || {});
    });
    Object.keys(cfg).forEach(function (id) {
      if (!rows.some((row) => row.id === id)) rows.push(Object.assign({ id: id }, cfg[id]));
    });
    return rows;
  }

  // stationConfig là một object (không phải mảng) nên không dùng được GLStore.create.
  function saveStationConfig(id, patch) {
    const cfg = Object.assign({}, GLStore.list('stationConfig'));
    cfg[id] = Object.assign({}, cfg[id], patch);
    GLStore.replace('stationConfig', cfg);
    return cfg[id];
  }

  function latestReading(stationId) {
    const rows = GLStore.list('readings').filter((r) => r.sensorId === stationId);
    if (!rows.length) return null;
    return rows.reduce((best, r) => (best.recordedAt < r.recordedAt ? r : best));
  }

  function submissionsSorted() {
    return GLStore.list('submissions').slice().sort(function (a, b) {
      return String(submittedAt(b)) < String(submittedAt(a)) ? -1 : 1;
    });
  }

  function submittedAt(sub) {
    return sub.submittedAt || sub.updatedAt || sub.createdAt || null;
  }

  // Bổ sung trường còn thiếu cho bài nộp mồi (submittedAt, lop, answers) ngay trong màn.
  function ensureSeedFields() {
    let changed = false;
    GLStore.list('submissions').forEach(function (sub, index) {
      const patch = {};
      if (!sub.submittedAt) {
        const base = new Date('2026-12-03T08:15:00+07:00').getTime() - index * 3 * 3600000;
        patch.submittedAt = new Date(base).toISOString();
      }
      if (!sub.lop) patch.lop = index % 2 === 0 ? 'CSE122 – K62 (nhóm 1)' : 'CSE122 – K62 (nhóm 2)';
      if (!Array.isArray(sub.answers)) patch.answers = SEED_ANSWERS[sub.id] || null;
      if (!sub.nhanXet && sub.status === 'Đã chấm') patch.nhanXet = 'Lập luận tốt, thiếu số liệu dẫn chứng ở bước 2.';
      if (Object.keys(patch).length) {
        const clean = {};
        Object.keys(patch).forEach(function (k) { if (patch[k] !== null) clean[k] = patch[k]; });
        if (Object.keys(clean).length) {
          GLStore.update('submissions', sub.id, clean);
          changed = true;
        }
      }
    });
    return changed;
  }

  /* ---------- KPI ---------- */

  function renderKpi(lessons, subs, stations, pending) {
    const published = lessons.filter((l) => l.status === 'Đã xuất bản').length;
    el('kpi-lessons').textContent = String(lessons.length);
    el('kpi-lessons-sub').textContent = published + ' đã xuất bản · ' + (lessons.length - published) + ' nháp hoặc lưu trữ';

    el('kpi-pending').textContent = String(pending.length);
    el('kpi-pending-sub').textContent = pending.length ? 'Muộn nhất ' + fmtDate(submittedAt(pending[0])) : 'Không còn bài chờ chấm';

    const graded = subs.filter((s) => s.status === 'Đã chấm');
    el('kpi-subs').textContent = String(subs.length);
    el('kpi-subs-sub').textContent = graded.length + ' bài đã chấm · trung bình ' + avg(graded) + '/10';

    const active = stations.filter((s) => s.active !== false && s.status !== 'Lưu trữ');
    const over = active.filter(function (s) {
      const r = latestReading(s.id);
      return r && s.threshold != null && r.aqi > s.threshold;
    });
    el('kpi-stations').textContent = String(active.length) + '/' + stations.length;
    el('kpi-stations-sub').textContent = over.length ? over.length + ' trạm đang vượt ngưỡng' : 'Tất cả trạm trong ngưỡng';
  }

  function avg(rows) {
    if (!rows.length) return '—';
    const sum = rows.reduce((acc, s) => acc + Number(s.score || 0), 0);
    return (sum / rows.length).toFixed(1);
  }

  /* ---------- bảng chờ chấm ---------- */

  function renderQueue(pending) {
    const body = el('queue-body');
    const top = pending.slice(0, 5);
    if (!top.length) {
      body.innerHTML = '<tr><td colspan="5"><div></div></td></tr>';
      GLShell.stateBox(body.querySelector('div'), 'success',
        'Đã chấm hết bài',
        'Hàng đợi trống. Bài nộp mới sẽ xuất hiện ở đây sau khi sinh viên gửi.',
        { label: 'Mở màn chấm bài', onClick: () => { window.location.href = GLShell.root + 'pages/teacher-grading.html'; } });
      el('queue-foot').textContent = 'Không còn bài chờ chấm.';
      return;
    }
    body.innerHTML = top.map(function (s) {
      return '<tr>'
        + '<th scope="row">' + escapeHtml(studentName(s.userId)) + '</th>'
        + '<td>' + escapeHtml(exerciseTitle(s.exerciseId)) + '</td>'
        + '<td>' + fmtDate(submittedAt(s)) + '</td>'
        + '<td><span class="tag tag-warn">Chờ chấm</span></td>'
        + '<td><a class="btn-icon" href="' + GLShell.root + 'pages/teacher-grading.html?sub=' + encodeURIComponent(s.id) + '">Chấm</a></td>'
        + '</tr>';
    }).join('');
    el('queue-foot').textContent = top.length + ' trên tổng số ' + pending.length + ' bài chờ chấm · bấm "Chấm" để mở màn 13.';
  }

  /* ---------- tiến độ lớp ---------- */

  function renderProgress(lessons, subs) {
    const box = el('progress-body');
    if (!subs.length) {
      GLShell.stateBox(box, 'empty', 'Chưa có dữ liệu tiến độ',
        'Lớp chưa nộp bài nào nên chưa tính được tỉ lệ hoàn thành.',
        { label: 'Tạo bài tập đầu tiên', onClick: () => { window.location.href = GLShell.root + 'pages/teacher-exercise-build.html'; } });
      return;
    }
    const groups = [
      { label: 'Ô nhiễm không khí', match: (t) => /Ô nhiễm|khí|AQI|PM/i.test(t) },
      { label: 'Nước và sinh thái', match: (t) => /nước|sinh thái|COD|rừng/i.test(t) },
      { label: 'Biến đổi khí hậu', match: (t) => /khí hậu|carbon|methane/i.test(t) },
      { label: 'Tái chế', match: (t) => /tái chế|nhựa|rác/i.test(t) },
    ];
    const pool = lessons.filter((l) => l.status !== 'Lưu trữ');
    const graded = subs.filter((s) => s.status === 'Đã chấm');
    const rows = groups.map(function (g) {
      const inGroup = pool.filter((l) => g.match(l.topic + ' ' + l.title));
      const doneRatio = pool.length ? Math.round(graded.length / subs.length * 100) : 0;
      const share = inGroup.length ? Math.min(100, doneRatio) : 0;
      return { label: g.label, count: inGroup.length, share: share };
    });
    const overall = Math.round(graded.length / subs.length * 100);
    box.innerHTML = '<div class="meter-row"><b>Tỉ lệ chấm xong toàn lớp</b><span>' + overall + '%</span></div>'
      + '<div class="meter"><div class="meter-fill" data-fill="overall"></div></div>'
      + rows.map(function (r, i) {
        return '<div class="meter-row"><span>' + escapeHtml(r.label) + ' · ' + r.count + ' bài</span><span>' + r.share + '%</span></div>'
          + '<div class="meter"><div class="meter-fill" data-fill="g' + i + '"></div></div>';
      }).join('')
      + '<p class="meta-note">Số sinh viên hoạt động: ' + GLStore.list('users').filter((u) => u.role === 'student').length
      + ' · Mỗi hàng là một chặng học trong lộ trình.</p>';
    box.querySelector('[data-fill="overall"]').style.width = overall + '%';
    rows.forEach(function (r, i) {
      box.querySelector('[data-fill="g' + i + '"]').style.width = r.share + '%';
    });
  }

  /* ---------- biểu đồ SVG thuần ---------- */

  function renderChart(subs) {
    const box = el('chart-box');
    const graded = subs.filter((s) => s.status === 'Đã chấm' && s.score != null);
    if (!graded.length) {
      GLShell.stateBox(box, 'empty', 'Chưa có điểm để vẽ',
        'Biểu đồ cần ít nhất một bài đã chấm. Hãy chấm thử một bài trong hàng đợi.',
        { label: 'Đi chấm bài', onClick: () => { window.location.href = GLShell.root + 'pages/teacher-grading.html'; } });
      return;
    }
    const byExercise = new Map();
    graded.forEach(function (s) {
      if (!byExercise.has(s.exerciseId)) byExercise.set(s.exerciseId, []);
      byExercise.get(s.exerciseId).push(Number(s.score));
    });
    const bars = Array.from(byExercise, function (entry) {
      const list = entry[1];
      return {
        label: exerciseTitle(entry[0]),
        value: list.reduce((a, b) => a + b, 0) / list.length,
        n: list.length,
      };
    });

    const W = 460;
    const H = 200;
    const padL = 34;
    const padB = 46;
    const plotW = W - padL - 12;
    const plotH = H - padB - 14;
    const slot = plotW / bars.length;
    const barW = Math.min(78, slot * 0.55);
    const yOf = (v) => 14 + plotH - (v / 10) * plotH;

    const grid = [0, 5, 10].map(function (tick) {
      const y = yOf(tick);
      return '<line x1="' + padL + '" y1="' + y + '" x2="' + (W - 12) + '" y2="' + y + '" stroke="#d9e9df" stroke-width="1" />'
        + '<text class="axis-label" x="' + (padL - 8) + '" y="' + (y + 4) + '" text-anchor="end">' + tick + '</text>';
    }).join('');

    const marks = bars.map(function (b, i) {
      const x = padL + slot * i + (slot - barW) / 2;
      const y = yOf(b.value);
      const h = Math.max(2, 14 + plotH - y);
      const mid = Math.max(14, y + h / 2);
      return '<rect class="bar-mid" x="' + x + '" y="' + mid + '" width="' + barW + '" height="' + (h / 2) + '" rx="6" />'
        + '<rect class="bar-top" x="' + x + '" y="' + y + '" width="' + barW + '" height="' + (h / 2) + '" rx="6" />'
        + '<text class="bar-cap" x="' + (x + barW / 2) + '" y="' + (y - 6) + '" text-anchor="middle">' + b.value.toFixed(1) + '</text>'
        + '<text class="axis-label" x="' + (x + barW / 2) + '" y="' + (H - padB + 18) + '" text-anchor="middle">' + escapeHtml(shorten(b.label)) + '</text>'
        + '<text class="axis-label" x="' + (x + barW / 2) + '" y="' + (H - padB + 33) + '" text-anchor="middle">' + b.n + ' bài</text>';
    }).join('');

    box.innerHTML = '<svg class="chart-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-labelledby="chart-title chart-desc">'
      + '<title id="chart-title">Điểm trung bình theo bài tập</title>'
      + '<desc id="chart-desc">' + escapeHtml(bars.map((b) => b.label + ': ' + b.value.toFixed(1) + '/10 trên ' + b.n + ' bài').join('; ')) + '</desc>'
      + grid + marks + '</svg>';
  }

  function shorten(text, max) {
    const limit = max || 18;
    return text.length > limit ? text.slice(0, limit - 1) + '…' : text;
  }

  /* ---------- trạm cảnh báo ---------- */

  function renderAlerts(stations) {
    const box = el('alert-body');
    const withData = stations.map(function (s) {
      const r = latestReading(s.id);
      return Object.assign({}, s, { last: r });
    }).filter((s) => s.last && s.active !== false && s.status !== 'Lưu trữ');
    if (!withData.length) {
      GLShell.stateBox(box, 'empty', 'Chưa có số liệu trạm nào',
        'Màn Cảm biến chưa ghi lượt đo nào, nên chưa đánh giá được ngưỡng.',
        { label: 'Xem trạm', onClick: () => { window.location.href = GLShell.root + 'pages/teacher-station-manage.html'; } });
      return;
    }
    const over = withData.filter((s) => s.threshold != null && s.last.aqi > s.threshold);
    const list = (over.length ? over : withData).slice(0, 4);
    box.innerHTML = list.map(function (s) {
      const overNow = s.threshold != null && s.last.aqi > s.threshold;
      const cls = overNow ? (s.last.aqi > s.threshold + 40 ? 'bad' : 'warn') : '';
      return '<div class="switch-row">'
        + '<span class="switch-text"><b><span class="dot-row"><span class="reading-dot ' + cls + '" aria-hidden="true"></span>'
        + escapeHtml(s.name) + '</span></b>'
        + '<span>AQI ' + s.last.aqi + ' · ngưỡng ' + (s.threshold == null ? 'chưa đặt' : s.threshold)
        + ' · lúc ' + fmtDate(s.last.recordedAt) + '</span></span>'
        + '<span class="' + (overNow ? 'tag tag-bad' : 'tag') + '">' + (overNow ? 'Vượt ngưỡng' : 'Trong ngưỡng') + '</span>'
        + '</div>';
    }).join('')
      + '<p class="meta-note">' + (over.length
        ? over.length + ' trạm vượt ngưỡng – cân nhắc nhắc lớp hạn chế hoạt động ngoài trời.'
        : 'Chưa trạm nào vượt ngưỡng. Danh sách hiển thị 4 trạm có số liệu gần nhất.') + '</p>';
  }

  /* ---------- điều phối 4 trạng thái cấp trang ---------- */

  const stateHost = document.querySelector('[data-state-host]');
  const pageStateBoxes = Array.from(document.querySelectorAll('[data-page-state]'));
  const previewState = new URLSearchParams(location.search).get('state');
  let demoState = pageStateBoxes.some(box => box.dataset.pageState === previewState) ? previewState : '';
  let currentState = '';
  let flashTimer;

  function showPageState(kind) {
    clearTimeout(flashTimer);
    currentState = kind;
    const active = demoState || kind;
    pageStateBoxes.forEach(box => { box.hidden = box.dataset.pageState !== active; });
    stateHost.hidden = Boolean(active);
    stateHost.setAttribute('aria-busy', String(active === 'loading'));
  }

  // Khi giảng viên thao tác, thoát chế độ xem trước và dùng lại trạng thái thật.
  if (demoState) {
    const exitPreview = function (event) {
      if (!demoState || !event.target.closest('button, a, input, select')) return;
      main.removeEventListener('click', exitPreview, true);
      main.removeEventListener('input', exitPreview, true);
      demoState = '';
      const url = new URL(location.href);
      url.searchParams.delete('state');
      history.replaceState(null, '', url);
      showPageState(currentState);
    };
    const main = document.querySelector('.app-main');
    main.addEventListener('click', exitPreview, true);
    main.addEventListener('input', exitPreview, true);
  }

  window.GLPageState = {
    show: showPageState,
    clear: function () { showPageState(''); },
    flash: function (kind) {
      const previous = currentState;
      showPageState(kind);
      flashTimer = setTimeout(() => showPageState(previous), 2500);
    },
  };

  document.querySelector('[data-state-retry]').addEventListener('click', () => render());
  document.querySelector('[data-state-reload]').addEventListener('click', () => showPageState(''));

  // Chỉ bù các danh sách trống, không đặt lại toàn bộ dữ liệu người dùng trong GLStore.
  el('restore-sample').addEventListener('click', async function () {
    showPageState('loading');
    try {
      const response = await fetch(GLShell.root + 'assets/data/db.json');
      if (!response.ok) throw new Error('Không tải được dữ liệu mẫu.');
      const sample = await response.json();
      await GLStore.load();
      for (const key of ['lessons', 'sensors', 'readings', 'submissions']) {
        if (!GLStore.list(key).length && Array.isArray(sample[key])) GLStore.replace(key, sample[key]);
      }
      render(true);
    } catch (error) {
      showPageState('error');
      el('greeting-sub').textContent = error.message;
    }
  });

  function render(refreshed = false) {
    const user = GLShell.user();
    el('greeting').textContent = 'Chào ' + (user ? user.name : 'thầy cô');
    el('greeting-sub').textContent = 'Bảng tóm tắt lớp hôm nay · mọi số liệu là dữ liệu demo lưu trên máy bạn.';

    if (!window.GLStore) {
      showPageState('error');
      el('greeting-sub').textContent = 'Không đọc được dữ liệu: tầng GLStore chưa nạp xong.';
      return;
    }

    showPageState('loading');
    GLShell.skeleton(el('kpi-state').querySelector('.skeleton-slot'), 3);

    GLStore.load()
      .then(function (db) {
        if (!db || !Array.isArray(db.submissions)) throw new Error('Cấu trúc dữ liệu không đúng');
        ensureSeedFields();
        const lessons = lessonsAll();
        const subs = submissionsSorted();
        const stations = stationsAll();
        const pending = subs.filter((s) => s.status === 'Chờ chấm');

        if (!lessons.length && !subs.length && !stations.length) {
          showPageState('empty');
          el('greeting-sub').textContent = 'Chưa có lớp, bài giảng, bài nộp hay trạm nào trong dữ liệu demo.';
          return;
        }

        showPageState('');
        renderKpi(lessons, subs, stations, pending);
        renderQueue(pending);
        renderProgress(lessons, subs);
        renderChart(subs);
        renderAlerts(stations);
        if (refreshed) {
          GLShell.toast('Đã làm mới số liệu.');
          window.GLPageState.flash('success');
        }
      })
      .catch(function (error) {
        showPageState('error');
        el('greeting-sub').textContent = 'Không đọc được số liệu lớp – '
          + (error && error.message ? error.message : 'lỗi không xác định') + '.';
      });
  }

  el('refresh').addEventListener('click', () => render(true));

  GLShell.init({ role: 'teacher', active: 'teacher-dashboard' });
  render();
})();
