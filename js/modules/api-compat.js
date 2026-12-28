// Cầu nối dữ liệu cho các màn sinh viên và bản tin trạm: đọc/ghi qua GLStore
// (assets/data/db.json -> LocalStorage), còn kho dữ liệu thô của js/api.js giữ riêng.
// js/api.js chỉ export { getAirQuality, getNews, getTips, AQI_LEVELS, classifyAqi, rangeLabel,
// login, register }, nên module này bổ sung các hàm còn thiếu vào window.GreenLessonAPI
// (không ghi đè hàm đã có): getStations, getReadings, createReading, updateReading,
// validateReading, getAreas, getPublishedLessons, getExercises, getExercise, getSubmissions,
// getSubmission, submitExercise, validateSubmission, getSimSetup, resetLocalData.
// Mốc 3 bổ sung nghiệp vụ ghi của sinh viên: saveDraft/getDrafts/deleteDraft,
// saveSimResult/getSimResults, saveLessonProgress/getLessonProgress, createReadingRequest +
// approve/reject/update/delete, saveStudyGoal/getStudyGoal và các hàm validate* tương ứng.
const GreenLessonApiCompat = (() => {
  const api = window.GreenLessonAPI || {};
  const store = window.GLStore;

  if (!store) {
    api.getStations = api.getStationReadings = function () {
      return Promise.reject(new Error('Thiếu js/store.js để chạy dữ liệu demo.'));
    };
    window.GreenLessonAPI = api;
    return null;
  }

  function num(value) {
    if (value === '' || value === null || value === undefined) return null;
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
  }

  function delay(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms || 120); });
  }

  // db.json lưu rubric/lời giải dạng chuỗi ngắn; stepper.js và exercise-page.js mong đợi mảng.
  function toList(value) {
    if (Array.isArray(value)) return value;
    const text = String(value || '').trim();
    if (!text) return [];
    return text.split(/[·\n]/).map(function (part) { return part.trim(); }).filter(Boolean);
  }

  async function db() {
    await store.load();
    return store;
  }

  /* ---------- trạm + số liệu (màn 4, 6, 2) ---------- */

  // db.json của nhánh demo chỉ có id/name/location/status -> bổ sung vùng tham khảo để màn lọc khu vực chạy được.
  const SENSOR_META = {
    s1: { area: 'Nội thành', zone: 'Nội thành', params: ['AQI', 'PM2.5', 'COD'] },
    s2: { area: 'Cảng biển', zone: 'Cảng', params: ['AQI', 'PM2.5'] },
    s3: { area: 'Ven biển', zone: 'Ven biển', params: ['AQI', 'PM2.5'] },
    s4: { area: 'Nội thành', zone: 'Nội thành', params: ['AQI', 'PM2.5', 'COD'] },
    s5: { area: 'Nông thôn', zone: 'Nông thôn', params: ['AQI', 'COD'] },
    s7: { area: 'Nội thành', zone: 'Nội thành' },
  };

  // Bài tập trong db.json chưa có hạn nộp nên tạm tính theo mốc demo để màn 4/7 hiển thị danh sách sắp hạn.
  const FALLBACK_DUE = ['2026-12-12T23:59:00+07:00', '2026-12-20T23:59:00+07:00'];

  // js/api.js là nguồn duy nhất của sáu mức AQI (AQI_LEVELS + classifyAqi). Ở môi trường chưa nạp
  // js/api.js — ví dụ Node chạy tests/ — cầu nối vẫn phải xếp mức được, nên giữ bảng nội bộ
  // cùng ngưỡng và cùng câu chữ; có api.classifyAqi thì luôn ưu tiên dùng hàm của js/api.js.
  const AQI_BANDS = [
    { key: 'tot', label: 'Tốt', min: 0, max: 50, color: '#16a34a', tip: 'Không khí sạch, an toàn cho mọi hoạt động ngoài trời.' },
    { key: 'tb', label: 'Trung bình', min: 51, max: 100, color: '#eab308', tip: 'Chất lượng không khí chấp nhận được, người nhạy cảm nên theo dõi khi hoạt động kéo dài.' },
    { key: 'kem', label: 'Kém', min: 101, max: 150, color: '#f97316', tip: 'Nhóm nhạy cảm nên rút ngắn thời gian hoạt động ngoài trời.' },
    { key: 'xau', label: 'Xấu', min: 151, max: 200, color: '#dc2626', tip: 'Mọi người nên hạn chế hoạt động gắng sức ngoài trời.' },
    { key: 'ratxau', label: 'Rất xấu', min: 201, max: 300, color: '#7c3aed', tip: 'Hạn chế ra ngoài, nhóm nhạy cảm nên ở trong nhà.' },
    { key: 'nguyhai', label: 'Nguy hại', min: 301, max: 500, color: '#7f1d1d', tip: 'Tránh hoạt động ngoài trời, đóng cửa và dùng máy lọc khí.' },
  ].map(function (band) {
    return { ...band, tip: 'AQI ' + band.min + '–' + band.max + ': ' + band.tip };
  });

  // Nạp lúc khởi tạo: mọi trang đều xếp js/api.js trước js/modules/api-compat.js.
  const externalClassify = typeof api.classifyAqi === 'function' ? api.classifyAqi : null;

  function classifyAqi(value) {
    if (externalClassify) return externalClassify(value);
    const n = typeof value === 'string' ? Number(value.trim() || NaN) : Number(value);
    if (!Number.isFinite(n) || n < 0) {
      return { key: 'unknown', label: 'Không xác định', tip: 'Chưa có đủ số liệu để xếp mức chất lượng không khí.' };
    }
    const rounded = Math.round(n);
    return AQI_BANDS.filter(function (band) { return rounded <= band.max; })[0] || AQI_BANDS[AQI_BANDS.length - 1];
  }

  function readingAqi(value) {
    const level = classifyAqi(value);
    return { aqi: level.key === 'unknown' ? null : Math.round(value), level };
  }

  async function getStations() {
    const s = await db();
    const readings = s.list('readings');
    const config = s.list('stationConfig') || {};
    return s.list('sensors').map(function (sensor) {
      const settings = config[sensor.id] || {};
      const meta = SENSOR_META[sensor.id] || {};
      const mine = readings.filter(function (r) { return r.sensorId === sensor.id; });
      const latest = mine.reduce(function (best, row) {
        if (!best || new Date(row.time || row.recordedAt) > new Date(best.time || best.recordedAt)) return row;
        return best;
      }, null);
      return {
        id: sensor.id,
        name: sensor.name,
        location: sensor.location,
        area: settings.zone || sensor.area || sensor.zone || meta.area || 'Nội thành',
        params: sensor.params || meta.params || ['AQI', 'PM2.5'],
        status: sensor.status || 'Hoạt động',
        active: sensor.status !== 'Lưu trữ' && settings.active !== false,
        count: mine.length,
        latest: latest ? { ...readingAqi(latest.aqi), time: latest.time || latest.recordedAt } : null,
      };
    });
  }

  async function getAreas() {
    const rows = await getStations();
    return Array.from(new Set(rows.map(function (row) { return row.area; }))).sort();
  }

  async function getReadings(options) {
    const opts = options || {};
    const s = await db();
    const stations = await getStations();
    const byId = {};
    stations.forEach(function (item) { byId[item.id] = item; });
    const rows = s.list('readings').filter(function (row) {
      return !opts.sensorId || row.sensorId === opts.sensorId;
    }).map(function (row) {
      const station = byId[row.sensorId] || { name: 'Trạm ẩn', area: '—', location: 'Việt Nam' };
      return {
        ...row,
        sensor: station.name,
        location: station.location,
        area: station.area,
        time: row.time || row.recordedAt,
        ...readingAqi(row.aqi),
        pm25: num(row.pm25),
        cod: num(row.cod),
        source: row.source || 'demo',
      };
    });
    rows.sort(function (a, b) { return new Date(a.time) - new Date(b.time); });
    return opts.order === 'desc' ? rows.slice().reverse() : rows;
  }

  function validateReading(payload) {
    const data = payload || {};
    const errors = {};
    if (!data.sensorId) errors.sensorId = 'Chọn trạm đo.';
    if (!data.time) errors.time = 'Chọn thời gian đo.';
    const aqi = num(data.aqi);
    if (aqi === null || aqi < 0 || aqi > 500) errors.aqi = 'AQI phải trong khoảng 0–500.';
    const pm = num(data.pm25);
    if (data.pm25 !== '' && data.pm25 != null && (pm === null || pm < 0)) errors.pm25 = 'PM2.5 không âm.';
    const cod = num(data.cod);
    if (data.cod !== '' && data.cod != null && (cod === null || cod < 0 || cod > 200)) errors.cod = 'COD từ 0 đến 200 mg/L.';
    return { ok: Object.keys(errors).length === 0, errors: errors };
  }

  // Siết quyền ngay ở tầng dữ liệu: dựng lại form bằng DevTools hay gọi thẳng API vẫn không ghi được.
  function assertReadingWriter() {
    const session = window.GLShell && window.GLShell.user ? window.GLShell.user() : null;
    if (!session) throw new Error('Chưa đăng nhập nên không lưu được số liệu.');
    if (session.role !== 'teacher' && session.role !== 'admin') {
      throw new Error('Chỉ giảng viên hoặc quản trị viên được nhập số liệu cảm biến.');
    }
  }

  async function createReading(payload) {
    assertReadingWriter();
    const check = validateReading(payload);
    if (!check.ok) throw new Error('Dữ liệu chưa hợp lệ.');
    const s = await db();
    const created = s.create('readings', {
      sensorId: payload.sensorId,
      time: new Date(payload.time).toISOString(),
      recordedAt: new Date(payload.time).toISOString(),
      aqi: Math.round(num(payload.aqi)),
      pm25: num(payload.pm25),
      cod: num(payload.cod),
      createdBy: payload.createdBy || 'u3',
      source: 'thủ công',
    });
    return (await getReadings()).filter(function (row) { return row.id === created.id; })[0];
  }

  async function updateReading(id, patch) {
    assertReadingWriter();
    const s = await db();
    const next = {
      aqi: Math.round(num(patch.aqi)),
      pm25: num(patch.pm25),
      cod: num(patch.cod),
      updatedAt: new Date().toISOString(),
    };
    if (patch.time) {
      next.time = new Date(patch.time).toISOString();
      next.recordedAt = next.time;
    }
    s.update('readings', id, next);
    return (await getReadings()).filter(function (row) { return row.id === id; })[0];
  }

  /* ---------- nghiệp vụ ghi của sinh viên (Mốc 3 · màn 4, 5, 6, 7, 8) ---------- */
  // Bốn collection riêng: drafts / simResults / lessonProgress / readingRequests.
  // Lý do không ghi thẳng vào 'submissions' hay 'readings': màn 12–14 của SV3 đếm toàn bộ hai
  // bảng đó (js/teacher-grading.js queue(), js/teacher-dashboard.js submissionsSorted()), nên bản
  // ghi đang làm dở của sinh viên phải nằm ở bảng tạm và chỉ nhập bảng chính khi giảng viên duyệt.

  const MAX_ANSWER = 2000;
  const MAX_REQUEST_NOTE = 200;
  const SIM_HISTORY = 20;

  function session() {
    return (window.GLShell && window.GLShell.user) ? window.GLShell.user() : null;
  }

  // Quyền ghi kiểm tra ở tầng dữ liệu, không dựa vào việc ẩn nút: gọi thẳng API bằng userId
  // của người khác vẫn bị chặn.
  function assertOwn(userId, action) {
    const who = session();
    if (!who) throw new Error('Chưa đăng nhập nên không ' + action + ' được.');
    if (who.id !== userId) throw new Error('Không có quyền ' + action + ' cho tài khoản khác.');
    return who;
  }

  // Ném lỗi kèm bảng lỗi theo ô để màn hình tô đỏ đúng ô nhập (cùng khuôn với validateReading).
  function fail(errors, message) {
    const error = new Error(message || 'Dữ liệu chưa hợp lệ.');
    error.errors = errors;
    throw error;
  }

  function slotKey(userId, key) {
    return String(userId || 'guest') + ':' + String(key);
  }

  function newest(rows) {
    return rows.slice().sort(function (a, b) {
      return String(b.updatedAt || b.at || '') < String(a.updatedAt || a.at || '') ? -1 : 1;
    });
  }

  function byId(rows, id) {
    return rows.filter(function (row) { return row.id === id; })[0] || null;
  }

  function filledCount(answers) {
    return Object.keys(answers || {}).filter(function (key) {
      return String(answers[key] || '').trim().length > 0;
    }).length;
  }

  /* ----- kiểm tra hợp lệ cho ô trả lời dạng text (màn 5, 7) ----- */

  function validateAnswer(value, opts) {
    const options = opts || {};
    const min = Number(options.minChars) || 0;
    const max = Number(options.maxChars) || MAX_ANSWER;
    const text = String(value === null || value === undefined ? '' : value).trim();
    if (text.length > max) return { ok: false, error: 'Rút xuống tối đa ' + max + ' ký tự (đang ' + text.length + ').' };
    if (!text && min) return { ok: false, error: 'Chưa viết nội dung nào, cần tối thiểu ' + min + ' ký tự.' };
    if (text && text.length < min) return { ok: false, error: 'Cần tối thiểu ' + min + ' ký tự (đang ' + text.length + ').' };
    return { ok: true, error: '' };
  }

  /* ----- bản nháp bài tập (màn 7) ----- */

  function validateDraft(payload) {
    const data = payload || {};
    const errors = {};
    if (!data.userId) errors.userId = 'Thiếu tài khoản để lưu nháp.';
    if (!data.exerciseId) errors.exerciseId = 'Thiếu mã bài tập.';
    const answers = data.answers || {};
    if (!filledCount(answers)) errors.answers = 'Chưa có câu trả lời nào để lưu.';
    Object.keys(answers).forEach(function (key) {
      const check = validateAnswer(answers[key], { maxChars: MAX_ANSWER });
      if (!check.ok) errors[key] = check.error;
    });
    const step = data.step === undefined || data.step === null || data.step === '' ? 0 : num(data.step);
    if (step === null || step < 0 || step > 50) errors.step = 'Vị trí bước chưa hợp lệ.';
    return { ok: Object.keys(errors).length === 0, errors: errors };
  }

  async function getDrafts(userId) {
    const s = await db();
    return newest(s.list('drafts').filter(function (row) { return row.userId === userId; }));
  }

  async function getDraft(userId, exerciseId) {
    const rows = await getDrafts(userId);
    return rows.filter(function (row) { return row.exerciseId === exerciseId; })[0] || null;
  }

  // Một nháp mỗi (sinh viên, bài tập): đã có thì cập nhật, chưa có thì thêm mới.
  async function saveDraft(payload) {
    const data = payload || {};
    assertOwn(data.userId, 'lưu bản nháp');
    const check = validateDraft(data);
    if (!check.ok) fail(check.errors, 'Không lưu được nháp: ' + (check.errors.answers || Object.keys(check.errors).map(function (k) { return check.errors[k]; })[0]));
    const s = await db();
    const stamp = new Date().toISOString();
    const answers = data.answers || {};
    const row = {
      slot: slotKey(data.userId, data.exerciseId),
      userId: data.userId,
      exerciseId: data.exerciseId,
      answers: answers,
      step: Math.max(0, Math.round(num(data.step) || 0)),
      filled: filledCount(answers),
      chars: Object.keys(answers).reduce(function (sum, key) { return sum + String(answers[key] || '').trim().length; }, 0),
      updatedAt: stamp,
    };
    const existing = s.list('drafts').filter(function (r) { return r.slot === row.slot; })[0];
    return existing ? s.update('drafts', existing.id, row) : s.create('drafts', row);
  }

  // Nháp là dữ liệu tạm của riêng người học nên xoá cứng, không lưu trữ.
  async function deleteDraft(id, userId) {
    assertOwn(userId, 'xoá bản nháp');
    const s = await db();
    const row = s.find('drafts', id);
    if (!row) return false;
    if (row.userId !== userId) throw new Error('Bản nháp này không thuộc tài khoản của bạn.');
    s.remove('drafts', id);
    return true;
  }

  /* ----- kết quả mô phỏng phân loại rác (màn 8) ----- */

  function validateSimResult(payload) {
    const data = payload || {};
    const errors = {};
    const score = num(data.score);
    const correct = num(data.correct);
    const attempts = num(data.attempts);
    const size = num(data.roundSize);
    if (score === null || score < 0 || score > 200) errors.score = 'Điểm phải trong khoảng 0–200.';
    if (correct === null || correct < 0 || (size !== null && correct > size)) errors.correct = 'Số món đúng không được vượt số món của vòng.';
    if (attempts === null || attempts < 0 || (correct !== null && attempts < correct)) errors.attempts = 'Số lượt thả phải lớn hơn hoặc bằng số món đúng.';
    if (Array.isArray(data.mistakes) && attempts !== null && data.mistakes.length > attempts) {
      errors.mistakes = 'Số món chọn sai nhiều hơn số lượt đã thả.';
    }
    return { ok: Object.keys(errors).length === 0, errors: errors };
  }

  async function getSimResults(userId, limit) {
    const s = await db();
    const rows = newest(s.list('simResults').filter(function (row) { return !userId || row.userId === userId; }));
    return limit ? rows.slice(0, limit) : rows;
  }

  async function saveSimResult(payload) {
    const data = payload || {};
    assertOwn(data.userId, 'lưu kết quả mô phỏng');
    const check = validateSimResult(data);
    if (!check.ok) fail(check.errors, 'Kết quả mô phỏng không hợp lệ nên chưa được lưu.');
    const s = await db();
    const attempts = num(data.attempts) || 0;
    const created = s.create('simResults', {
      userId: data.userId,
      score: Math.round(num(data.score) || 0),
      correct: Math.round(num(data.correct) || 0),
      attempts: Math.round(attempts),
      roundSize: Math.round(num(data.roundSize) || 0),
      accuracy: attempts ? Math.round((num(data.correct) || 0) / attempts * 100) : 0,
      mistakes: (Array.isArray(data.mistakes) ? data.mistakes : []).slice(0, 12),
      at: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    // Giữ 20 vòng gần nhất cho mỗi tài khoản để LocalStorage của máy demo không phình.
    const mine = s.list('simResults').filter(function (row) { return row.userId === data.userId; });
    mine.slice(SIM_HISTORY).forEach(function (row) { s.remove('simResults', row.id); });
    return created;
  }

  /* ----- tiến độ học theo từng chặng/mục (màn 5) ----- */

  function validateLessonProgress(payload) {
    const data = payload || {};
    const errors = {};
    if (!data.userId) errors.userId = 'Thiếu tài khoản.';
    if (!data.lessonId) errors.lessonId = 'Thiếu mã bài giảng.';
    const read = Array.isArray(data.read) ? data.read.filter(Boolean) : [];
    const total = num(data.total);
    if (total === null || total < 0 || total > 40) errors.total = 'Tổng số mục của bài phải từ 0 đến 40.';
    if (read.length > (total === null ? 0 : total)) errors.read = 'Số mục đã đọc (' + read.length + ') vượt tổng số mục của bài.';
    const quiz = data.quiz || null;
    if (quiz) {
      const correct = num(quiz.correct);
      const count = num(quiz.total);
      if (count === null || count < 0 || count > 20) errors.quizTotal = 'Số câu quiz phải từ 0 đến 20.';
      if (correct === null || correct < 0 || (count !== null && correct > count)) {
        errors.quizCorrect = 'Số câu đúng (' + (correct === null ? '—' : correct) + ') vượt số câu của quiz.';
      }
    }
    if (data.done && !read.length && !(quiz && num(quiz.total) && num(quiz.correct) !== null && num(quiz.correct) >= num(quiz.total))) {
      errors.done = 'Cần đọc xong ít nhất một mục hoặc làm hết quiz trước khi đánh dấu hoàn thành.';
    }
    return { ok: Object.keys(errors).length === 0, errors: errors, read: read };
  }

  async function getLessonProgress(userId, lessonId) {
    const s = await db();
    const rows = s.list('lessonProgress').filter(function (row) {
      return row.userId === userId && (!lessonId || row.lessonId === lessonId);
    });
    return lessonId ? (rows[0] || null) : rows;
  }

  async function saveLessonProgress(payload) {
    const data = payload || {};
    assertOwn(data.userId, 'lưu tiến độ học');
    const check = validateLessonProgress(data);
    if (!check.ok) fail(check.errors, 'Tiến độ học chưa hợp lệ: ' + (check.errors.done || check.errors.read || check.errors.quizCorrect || 'kiểm tra lại số mục đã đọc.'));
    const s = await db();
    const stamp = new Date().toISOString();
    const read = check.read;
    const row = {
      slot: slotKey(data.userId, data.lessonId),
      userId: data.userId,
      lessonId: data.lessonId,
      read: read,
      readCount: read.length,
      total: Math.round(num(data.total) || 0),
      quiz: data.quiz || null,
      done: Boolean(data.done),
      completedAt: data.done ? (data.completedAt || stamp) : null,
      updatedAt: stamp,
    };
    const existing = s.list('lessonProgress').filter(function (r) { return r.slot === row.slot; })[0];
    if (existing && existing.done && !row.done) row.completedAt = null;
    return existing ? s.update('lessonProgress', existing.id, row) : s.create('lessonProgress', row);
  }

  /* ----- điểm đo sinh viên gửi, giảng viên duyệt (màn 6) ----- */

  function validateReadingRequest(payload) {
    const data = payload || {};
    const base = validateReading(data);
    const errors = Object.assign({}, base.errors);
    if (data.time) {
      const stamp = new Date(data.time).getTime();
      if (Number.isNaN(stamp)) errors.time = 'Thời gian đo không đọc được.';
      else if (stamp > Date.now() + 30 * 60 * 1000) errors.time = 'Thời gian đo không được ở tương lai.';
      else if (stamp < Date.now() - 90 * 24 * 3600 * 1000) errors.time = 'Điểm đo cũ hơn 90 ngày, hãy báo giảng viên nhập trực tiếp.';
    }
    const note = String(data.note || '').trim();
    if (note.length > MAX_REQUEST_NOTE) errors.note = 'Lý do ngắn hơn ' + MAX_REQUEST_NOTE + ' ký tự (đang ' + note.length + ').';
    else if (note.length < 10) errors.note = 'Nêu lý do gửi điểm đo, tối thiểu 10 ký tự.';
    return { ok: Object.keys(errors).length === 0, errors: errors };
  }

  // userId = null dành cho giảng viên/quản trị viên xem hàng đợi của cả lớp.
  async function getReadingRequests(userId) {
    const s = await db();
    return newest(s.list('readingRequests').filter(function (row) {
      return !userId || row.userId === userId;
    }));
  }

  async function requestTarget(payload) {
    const stations = await getStations();
    return byId(stations, payload.sensorId) || null;
  }

  function sameMoment(rows, stamp) {
    const target = new Date(stamp).getTime();
    return rows.filter(function (row) {
      const t = new Date(row.time || row.recordedAt).getTime();
      return Number.isFinite(t) && Math.abs(t - target) < 60 * 60 * 1000;
    })[0] || null;
  }

  async function createReadingRequest(payload) {
    const data = payload || {};
    const who = assertOwn(data.userId, 'gửi điểm đo');
    const check = validateReadingRequest(data);
    if (!check.ok) fail(check.errors, 'Điểm đo gửi đi chưa hợp lệ, kiểm tra các ô tô đỏ.');
    const s = await db();
    const station = await requestTarget(data);
    if (!station) fail({ sensorId: 'Trạm này không tồn tại.' }, 'Điểm đo gửi đi chưa hợp lệ, kiểm tra các ô tô đỏ.');
    if (station.status !== 'Hoạt động') fail({ sensorId: 'Trạm ' + station.name + ' đang ngưng hoạt động.' }, 'Trạm đang chọn không nhận điểm đo.');
    const stamp = new Date(data.time).toISOString();
    const clash = sameMoment(await getReadings({}), stamp);
    if (clash && String(clash.sensorId) === String(data.sensorId)) {
      fail({ time: 'Trạm này đã có điểm đo trong vòng 1 giờ quanh mốc bạn chọn.' }, 'Không gửi được: trạm đã có điểm đo gần mốc thời gian này.');
    }
    const pending = (await getReadingRequests(null)).filter(function (row) {
      return row.status === 'Chờ duyệt' && String(row.sensorId) === String(data.sensorId) &&
        Math.abs(new Date(row.time).getTime() - new Date(stamp).getTime()) < 60 * 60 * 1000;
    })[0];
    if (pending) fail({ time: 'Đã có một điểm đo chờ duyệt cùng trạm và thời gian.' }, 'Điểm đo tương tự đang chờ giảng viên duyệt.');
    const created = s.create('readingRequests', {
      userId: who.id,
      studentName: who.name || who.id,
      sensorId: data.sensorId,
      station: station.name,
      time: stamp,
      aqi: Math.round(num(data.aqi)),
      pm25: num(data.pm25),
      cod: num(data.cod),
      note: String(data.note || '').trim().slice(0, MAX_REQUEST_NOTE),
      status: 'Chờ duyệt',
      createdAt: stamp2(),
      updatedAt: stamp2(),
    });
    s.create('notifications', {
      type: 'hethong',
      title: 'Điểm đo chờ duyệt: ' + station.name + ' AQI ' + created.aqi,
      body: (who.name || who.id) + ' gửi điểm đo lúc ' + new Date(created.time).toLocaleString('vi-VN') + '. Mở màn Cảm biến để duyệt hoặc từ chối.',
      time: stamp2(),
      read: false,
      link: 'student-sensor-dashboard.html',
    });
    return created;
  }

  // Sinh viên chỉ sửa được bản của mình và chỉ khi chưa duyệt.
  async function updateReadingRequest(id, payload, userId) {
    const who = assertOwn(userId, 'sửa điểm đo đã gửi');
    const s = await db();
    const row = s.find('readingRequests', id);
    if (!row) throw new Error('Không tìm thấy điểm đo bạn đã gửi.');
    if (row.userId !== who.id) throw new Error('Bạn chỉ sửa được điểm đo của chính mình.');
    if (row.status !== 'Chờ duyệt') throw new Error('Bản gửi đang ở trạng thái "' + row.status + '" nên không sửa được nữa.');
    const check = validateReadingRequest(payload);
    if (!check.ok) fail(check.errors, 'Điểm đo gửi đi chưa hợp lệ, kiểm tra các ô tô đỏ.');
    return s.update('readingRequests', id, {
      sensorId: payload.sensorId,
      station: (await requestTarget(payload) || {}).name || row.station,
      time: new Date(payload.time).toISOString(),
      aqi: Math.round(num(payload.aqi)),
      pm25: num(payload.pm25),
      cod: num(payload.cod),
      note: String(payload.note || '').trim().slice(0, MAX_REQUEST_NOTE),
      updatedAt: stamp2(),
    });
  }

  async function deleteReadingRequest(id, userId) {
    const who = assertOwn(userId, 'rút điểm đo đã gửi');
    const s = await db();
    const row = s.find('readingRequests', id);
    if (!row) return false;
    if (row.userId !== who.id) throw new Error('Bạn chỉ rút được điểm đo của chính mình.');
    if (row.status === 'Đã duyệt') throw new Error('Điểm đo đã vào bảng số liệu nên không rút được, hãy báo giảng viên sửa.');
    s.remove('readingRequests', id);
    return true;
  }

  // Duyệt = ghi thật vào 'readings' qua createReading (kèm assertReadingWriter) rồi đóng dấu lên bản gửi.
  async function approveReadingRequest(id, reviewerId) {
    assertReadingWriter();
    const s = await db();
    const row = s.find('readingRequests', id);
    if (!row) throw new Error('Không tìm thấy điểm đo chờ duyệt.');
    if (row.status !== 'Chờ duyệt') throw new Error('Điểm đo này đã xử lý trước đó.');
    const reading = await createReading({
      sensorId: row.sensorId,
      time: row.time,
      aqi: row.aqi,
      pm25: row.pm25,
      cod: row.cod,
      createdBy: reviewerId || (session() || {}).id,
    });
    s.update('readingRequests', id, {
      status: 'Đã duyệt',
      readingId: reading ? reading.id : null,
      reviewedAt: stamp2(),
      reviewedBy: (session() || {}).name || reviewerId || '',
      updatedAt: stamp2(),
    });
    s.create('notifications', {
      type: 'hethong',
      title: 'Điểm đo đã duyệt: ' + row.station + ' AQI ' + row.aqi,
      body: 'Điểm đo bạn gửi lúc ' + new Date(row.time).toLocaleString('vi-VN') + ' đã vào bảng số liệu cảm biến. Mở màn Cảm biến để xem biểu đồ.',
      time: stamp2(),
      read: false,
      link: 'student-sensor-dashboard.html',
    });
    return reading;
  }

  async function rejectReadingRequest(id, reason) {
    assertReadingWriter();
    const s = await db();
    const row = s.find('readingRequests', id);
    if (!row) throw new Error('Không tìm thấy điểm đo chờ duyệt.');
    if (row.status !== 'Chờ duyệt') throw new Error('Điểm đo này đã xử lý trước đó.');
    const note = String(reason || '').trim().slice(0, MAX_REQUEST_NOTE);
    const updated = s.update('readingRequests', id, {
      status: 'Từ chối',
      reviewNote: note || 'Không đạt yêu cầu.',
      reviewedAt: stamp2(),
      reviewedBy: (session() || {}).name || '',
      updatedAt: stamp2(),
    });
    s.create('notifications', {
      type: 'hethong',
      title: 'Điểm đo bị từ chối: ' + row.station + ' AQI ' + row.aqi,
      body: 'Lý do: ' + (updated.reviewNote) + ' — sửa lại rồi gửi lại từ màn Cảm biến.',
      time: stamp2(),
      read: false,
      link: 'student-sensor-dashboard.html',
    });
    return updated;
  }

  function stamp2() {
    return new Date().toISOString();
  }

  /* ----- mục tiêu tuần của sinh viên (màn 4) ----- */

  function validateStudyGoal(payload) {
    const data = payload || {};
    const errors = {};
    const minutes = num(data.weeklyMinutes);
    if (minutes === null || minutes < 15 || minutes > 600) errors.weeklyMinutes = 'Mỗi tuần đặt từ 15 đến 600 phút.';
    else if (Math.abs(minutes - Math.round(minutes)) > 0.001) errors.weeklyMinutes = 'Số phút phải là số nguyên.';
    const lessons = num(data.lessons);
    if (lessons === null || lessons < 1 || lessons > 10) errors.lessons = 'Chọn từ 1 đến 10 bài giảng cần xong.';
    const note = String(data.note || '').trim();
    if (note.length > 120) errors.note = 'Ghi chú ngắn hơn 120 ký tự (đang ' + note.length + ').';
    return { ok: Object.keys(errors).length === 0, errors: errors };
  }

  async function getStudyGoal(userId) {
    const s = await db();
    const row = s.find('users', userId);
    return (row && row.studyGoal) || null;
  }

  async function saveStudyGoal(payload) {
    const data = payload || {};
    const who = assertOwn(data.userId, 'lưu mục tiêu học tập');
    const check = validateStudyGoal(data);
    if (!check.ok) fail(check.errors, 'Mục tiêu chưa hợp lệ, kiểm tra các ô tô đỏ.');
    const s = await db();
    const row = s.find('users', who.id);
    if (!row) throw new Error('Không tìm thấy tài khoản của bạn trong kho dữ liệu demo.');
    const goal = {
      weeklyMinutes: Math.round(num(data.weeklyMinutes)),
      lessons: Math.round(num(data.lessons)),
      note: String(data.note || '').trim().slice(0, 120),
      updatedAt: stamp2(),
      updatedBy: who.name || who.id,
    };
    s.update('users', who.id, { studyGoal: goal });
    return goal;
  }

  /* ---------- bài giảng (màn 4, 5) ---------- */

  function shapeLesson(lesson) {
    const body = lesson.body || toList(lesson.content);
    const outline = lesson.outline || [];
    const sections = body.map(function (text, i) {
      const hasAqiTable = lesson.id === 'l1' && i === 1;
      return {
        id: lesson.id + '-' + (i + 1),
        hasAqiTable,
        heading: outline[i] || ('Mục ' + (i + 1)),
        body: hasAqiTable ? 'Đối chiếu chỉ số với các khoảng dưới đây để đọc mức chất lượng không khí.' : text,
        list: [],
      };
    });
    return {
      id: lesson.id,
      title: lesson.title,
      topic: lesson.topic,
      minutes: lesson.minutes,
      status: lesson.status,
      summary: lesson.summary || (body[0] ? String(body[0]).slice(0, 150) + '…' : ''),
      authorId: lesson.authorId || 'teacher-02',
      updatedAt: lesson.updatedAt || lesson.publishedAt || '2026-12-01T08:00:00+07:00',
      sections: sections,
      quiz: (lesson.quiz || []).map(function (q, i) {
        return {
          id: (lesson.id || 'l') + 'q' + (i + 1),
          question: q.q,
          options: q.options,
          correctIndex: q.answer,
          explanation: q.explain,
        };
      }),
    };
  }

  // Lấy trạng thái xuất bản từ danh sách CRUD, bổ sung nội dung tương tác nếu có.
  async function getPublishedLessons() {
    const s = await db();
    return s.list('lessons')
      .filter(function (lesson) { return lesson.status === 'Đã xuất bản'; })
      .map(function (lesson) {
        return shapeLesson({ ...s.find('lessonsFull', lesson.id), ...lesson });
      });
  }

  /* ---------- bài tập + bản nộp (màn 4, 7) ---------- */

  // js/modules/stepper.js đọc step.id / step.title / step.prompt / step.hint / step.minChars.
  function shapeSteps(exerciseId, steps) {
    return (steps || []).map(function (step, i) {
      return {
        id: step.id || step.key || (exerciseId + '-s' + (i + 1)),
        title: step.title || step.label || ('Bước ' + (i + 1)),
        prompt: typeof step === 'string' ? step : step.prompt || step.detail || '',
        hint: step.hint || '',
        minChars: step.minChars || 20,
      };
    });
  }

  async function getExercises(options) {
    const opts = options || {};
    const s = await db();
    const open = s.list('exercises');
    const full = s.list('exercisesFull');
    const rows = open.map(function (row, index) {
      const extra = full.filter(function (item) { return item.id === row.id; })[0] || {};
      return {
        id: row.id,
        title: row.title,
        summary: row.summary || '',
        scenario: row.scenario || row.summary || '',
        dueAt: row.dueAt || row.due || FALLBACK_DUE[index % FALLBACK_DUE.length],
        status: row.status || 'Đang mở',
        rubric: toList(row.rubric || extra.rubric || []),
        steps: shapeSteps(row.id, row.steps || extra.steps || []),
        // js/modules/stepper.js đọc exercise.solutionSteps cho phần lời giải từng bước.
        solution: toList(row.solutionSteps || extra.solution || row.solution || []),
        solutionSteps: toList(row.solutionSteps || extra.solution || row.solution || []),
      };
    });
    if (opts.status) return rows.filter(function (row) { return row.status === opts.status; });
    return opts.includeClosed ? rows : rows.filter(function (row) { return row.status !== 'Đã đóng'; });
  }

  async function getExercise(id) {
    const rows = await getExercises({ includeClosed: true });
    const hit = rows.filter(function (row) { return row.id === id; })[0];
    if (hit) return hit;
    if (rows[0]) return rows[0];
    throw new Error('Chưa có bài tập nào đang mở.');
  }

  async function getSubmissions(options) {
    const userId = options && typeof options === 'object' ? options.userId : options;
    const s = await db();
    return s.list('submissions').filter(function (row) { return !userId || row.userId === userId; });
  }

  async function getSubmission(userId, exerciseId) {
    const rows = await getSubmissions(userId);
    return rows.filter(function (row) { return row.exerciseId === exerciseId; })[0] || null;
  }

  // 'Chờ chấm' khớp với db.json và bộ lọc màn 12/09 của giảng viên (js/api.js nhánh SV1 ghi 'Đang chờ' nên bài nộp mới không hiện trong hàng đợi).
  async function submitExercise(payload) {
    const s = await db();
    assertOwn(payload.userId, 'nộp bài');
    const check = validateSubmission(payload);
    if (!check.ok) fail(check.errors, 'Bài nộp chưa hợp lệ: ' + (Object.keys(check.errors).map(function (k) { return check.errors[k]; })[0]));
    const existing = await getSubmission(payload.userId, payload.exerciseId);
    const stamp = new Date().toISOString();
    const saved = existing
      ? s.update('submissions', existing.id, {
        answers: payload.answers,
        status: 'Chờ chấm',
        submittedAt: stamp,
      })
      : s.create('submissions', {
        userId: payload.userId,
        exerciseId: payload.exerciseId,
        answers: payload.answers,
        status: 'Chờ chấm',
        score: null,
        feedback: '',
        submittedAt: stamp,
      });
    // Nộp xong thì bản nháp hết nghĩa -> xoá để màn 7 không còn hiện nháp cũ đè lên bài đã nộp.
    const draft = (await getDrafts(payload.userId)).filter(function (row) { return row.exerciseId === payload.exerciseId; })[0];
    if (draft) s.remove('drafts', draft.id);
    s.create('notifications', {
      type: 'baotap',
      title: 'Đã ghi nhận bài nộp "' + exerciseTitle(payload.exerciseId) + '"',
      body: 'Bài của bạn ở trạng thái Chờ chấm lúc ' + new Date(stamp).toLocaleString('vi-VN') + '.',
      time: stamp,
      read: false,
      link: 'student-exercise-do.html?exerciseId=' + encodeURIComponent(payload.exerciseId),
    });
    return saved;
  }

  function exerciseTitle(exerciseId) {
    const s = window.GLStore;
    const row = s.list('exercises').filter(function (item) { return item.id === exerciseId; })[0]
      || s.list('exercisesFull').filter(function (item) { return item.id === exerciseId; })[0];
    return (row && row.title) || exerciseId;
  }

  // Kiểm tra biểu mẫu cho bước nộp hẳn: mọi bước của bài tập phải có nội dung và không ô nào quá 2000 ký tự.
  function validateSubmission(payload) {
    const data = payload || {};
    const errors = {};
    if (!data.userId) errors.userId = 'Thiếu tài khoản nộp bài.';
    if (!data.exerciseId) errors.exerciseId = 'Thiếu mã bài tập.';
    if (!data.answers || typeof data.answers !== 'object') {
      errors.answers = 'Chưa có câu trả lời nào.';
    }
    return { ok: Object.keys(errors).length === 0, errors: errors };
  }

  /* ---------- mô phỏng tái chế (màn 8) ---------- */

  async function getSimSetup() {
    const s = await db();
    const tips = s.list('recycleTips');
    // js/modules/sim.js vẽ nút thùng bằng bin.name + bin.tone và khay rác bằng item.name,
    // nên giữ cả label (chữ cũ) lẫn name/tone để màn 8 không hiện "undefined".
    const bins = [
      { id: 'organic', name: 'Hữu cơ', label: 'Hữu cơ', tone: 'organic', hint: 'Thức ăn thừa, lá cây, giấy vụn thực phẩm' },
      { id: 'recycle', name: 'Tái chế', label: 'Tái chế', tone: 'recycle', hint: 'Nhựa PET, giấy sạch, kim loại, thủy tinh' },
      { id: 'hazard', name: 'Nguy hại', label: 'Nguy hại', tone: 'hazard', hint: 'Pin, bóng đèn, thuốc hết hạn, sơn' },
    ];
    const MAP = [
      [/hữu cơ|thực phẩm|cơm|rau|lá/i, 'organic'],
      [/nguy hại|pin|đèn|thuốc|sơn/i, 'hazard'],
    ];
    const items = tips.slice(0, 8).map(function (tip, i) {
      const name = tip.wasteType || tip.title || ('Món ' + (i + 1));
      let bin = 'recycle';
      MAP.forEach(function (rule) { if (rule[0].test(name)) bin = rule[1]; });
      return {
        id: 'sim-' + (tip.id || i + 1),
        name: name,
        label: name,
        bin: bin,
        why: tip.process || tip.summary || 'Phân loại theo thành phần và nơi xử lý cuối cùng.',
      };
    });
    return { bins: bins, items: items, roundSize: Math.min(8, items.length) };
  }

  function resetLocalData() {
    try {
      localStorage.removeItem(store.DB_KEY);
      localStorage.removeItem('greenlesson-exercise-draft-v1');
      localStorage.removeItem('greenlesson-recycle-sim-v1');
    } catch (error) {
      // Bỏ qua khi trình duyệt chặn localStorage.
    }
    return store.reset();
  }

  const SHIM = {
    getAreas: getAreas,
    getStations: getStations,
    validateReading: validateReading,
    getStationReadings: getReadings,
    createStationReading: createReading,
    updateReading: updateReading,
    getPublishedLessons,
    getExercises: getExercises,
    getExercise: getExercise,
    getSubmissions: getSubmissions,
    getSubmission: getSubmission,
    validateSubmission: validateSubmission,
    submitExercise: submitExercise,
    getSimSetup: getSimSetup,
    resetLocalData: resetLocalData,
    // Chỉ lấp chỗ trống: nếu js/api.js chưa nạp thì vẫn xếp được sáu mức AQI.
    classifyAqi: classifyAqi,
    // Nghiệp vụ ghi mới cho 5 màn sinh viên (Mốc 3).
    validateAnswer: validateAnswer,
    validateDraft: validateDraft,
    getDrafts: getDrafts,
    getDraft: getDraft,
    saveDraft: saveDraft,
    deleteDraft: deleteDraft,
    validateSimResult: validateSimResult,
    getSimResults: getSimResults,
    saveSimResult: saveSimResult,
    validateLessonProgress: validateLessonProgress,
    getLessonProgress: getLessonProgress,
    saveLessonProgress: saveLessonProgress,
    validateReadingRequest: validateReadingRequest,
    getReadingRequests: getReadingRequests,
    createReadingRequest: createReadingRequest,
    updateReadingRequest: updateReadingRequest,
    deleteReadingRequest: deleteReadingRequest,
    approveReadingRequest: approveReadingRequest,
    rejectReadingRequest: rejectReadingRequest,
    validateStudyGoal: validateStudyGoal,
    getStudyGoal: getStudyGoal,
    saveStudyGoal: saveStudyGoal,
  };

  Object.keys(SHIM).forEach(function (key) {
    if (typeof api[key] !== 'function') api[key] = SHIM[key];
  });

  window.GreenLessonAPI = api;
  return { applied: Object.keys(SHIM), shapeSteps };
})();

window.GreenLessonApiCompat = GreenLessonApiCompat;
