// Tầng dữ liệu demo: đọc assets/data/db.json một lần rồi làm việc với LocalStorage.
// Xoá bản ghi là "lưu trữ" (soft delete) để màn quản trị xem lại được lịch sử.
const GLStore = (() => {
  // Key riêng: js/api.js ghi 'greenlesson-db-v1' bằng nội dung db.json mỗi lần tải trang, dùng chung sẽ mất dữ liệu đã sửa.
  const DB_KEY = 'greenlesson-store-v1';
  // Đổi SEED_TAG mỗi khi sửa dữ liệu mẫu trong db.json để máy đã xem bản cũ nhận bản mới.
  const SEED_TAG = '2026-12-28a';
  const SEED_PATH = (window.GLShell && window.GLShell.root ? window.GLShell.root : '') + 'assets/data/db.json';
  const MOCK_API_BASE = 'https://6b328b2200e8d9460310d893.mockapi.io/api/v1';
  const REMOTE_RESOURCES = ['users'];

  function syncRemote(method, name, id, payload) {
    if (!MOCK_API_BASE || REMOTE_RESOURCES.indexOf(name) === -1) return;
    const url = id ? (MOCK_API_BASE + '/' + name + '/' + encodeURIComponent(id)) : (MOCK_API_BASE + '/' + name);
    const opts = { method: method, headers: { 'Content-Type': 'application/json' } };
    if (payload) opts.body = JSON.stringify(payload);
    fetch(url, opts).catch(function () {});
  }

  const EXTRA = {
    notifications: [
      { id: 'n1', type: 'diem', title: 'Bài “Đề xuất giải pháp tái chế” đã có điểm', body: 'Giảng viên chấm 8/10, kèm nhận xét về bước đề xuất.', time: '2026-12-03T09:20:00+07:00', read: false, link: 'student-exercise-do.html' },
      { id: 'n2', type: 'canhbao', title: 'Cảnh báo AQI trạm Hà Nội vượt ngưỡng', body: 'Chỉ số 140 – mức Kém, đề nghị hạn chế hoạt động ngoài trời.', time: '2026-12-03T07:05:00+07:00', read: false, aqi: 140, link: 'student-sensor-dashboard.html' },
      { id: 'n3', type: 'baotap', title: 'Bài tập mới: Phân tích AQI 3 ngày', body: 'Hạn nộp 12/12/2026.', time: '2026-12-02T15:40:00+07:00', read: false, link: 'student-exercise-do.html' },
      { id: 'n4', type: 'hethong', title: 'Nhóm đã duyệt 3 hướng dẫn tái chế', body: 'Nhựa, giấy, pin & ắc quy hiển thị ở cẩm nang công khai.', time: '2026-12-01T11:00:00+07:00', read: true, link: 'admin-recycle-management.html' },
      { id: 'n5', type: 'diem', title: 'Kết quả kiểm tra chặng 2 đã lưu', body: 'Đạt – xem lại lời giải ở trang chặng.', time: '2026-11-30T20:15:00+07:00', read: true, link: 'visitor-track-water.html' },
      // Truong aqi giup man 22 loc theo nguong chon o man 21: 96 thuoc Trung binh nen an khi nguong 100.
      { id: 'n6', type: 'canhbao', title: 'AQI trạm Đà Nẵng ở mức Trung bình', body: 'Chỉ số 96 – chưa vượt ngưỡng Kém, không cần hạn chế hoạt động ngoài trời.', time: '2026-12-03T06:20:00+07:00', read: false, aqi: 96, link: 'student-sensor-dashboard.html' },
      // Ban tong hop ca tuan: cong tac "Ban tin hang tuan" o man 21 giu lai dung muc nay, khong lien quan thong bao bai tap moi.
      { id: 'n7', type: 'hethong', digest: true, title: 'Bản tin tuần 51: 2 bài mới và 1 kết quả', body: 'Tóm tắt những gì xảy ra với lớp trong tuần qua.', time: '2026-12-01T08:00:00+07:00', read: true, link: 'student-dashboard.html' },
    ],
    exercisesFull: [
      { id: 'e1', title: 'Phân tích AQI 3 ngày', steps: [
        { key: 'receive', label: 'Nhận số liệu', prompt: 'Ghi lại AQI, PM2.5 của 3 ngày gần nhất ở trạm bạn chọn.', hint: 'Lấy ở màn Cảm biến, bảng số liệu.' },
        { key: 'assess', label: 'Đánh giá', prompt: 'Xếp mỗi ngày vào mức nào theo ngưỡng AQI và giải thích vì sao.', hint: 'So sánh 51–100 Trung bình, 101–150 Kém.' },
        { key: 'solve', label: 'Đề xuất giải pháp', prompt: 'Đề xuất 2 biện pháp giảm phơi nhiễm cho trường.', hint: 'Cân nhắc lịch học ngoài trời và khẩu trang.' },
      ], rubric: 'Đúng dữ liệu 3đ · Lập luận 4đ · Giải pháp khả thi 3đ', solution: [
        'Ngày 1 AQI 128 (Kém): hạn chế thể dục ngoài trời, đóng cửa sổ lớp hướng đường.',
        'Ngày 2 AQI 140 (Kém): đỉnh bụi do nghịch nhiệt sáng sớm, dời hoạt động ngoài trời sang 10–11h.',
        'Đề xuất: bảng AQI ở cổng trường + kế hoạch học ngoài trời theo ngưỡng, khẩu trang đạt chuẩn cho nhóm nhạy cảm.',
      ], status: 'Đã xuất bản', due: '2026-12-12' },
      { id: 'e2', title: 'Đề xuất giải pháp tái chế', steps: [
        { key: 'pick', label: 'Chọn loại chất thải', prompt: 'Chọn một loại chất thải phổ biến nhất ở ký túc xá của bạn.', hint: 'Nhựa, giấy, thực phẩm.' },
        { key: 'flow', label: 'Vẽ quy trình', prompt: 'Mô tả quy trình xử lý từ lúc thu gom đến lúc tái sinh.', hint: 'Dùng 3–5 bước.' },
        { key: 'cost', label: 'Chi phí và lợi ích', prompt: 'Ước tính lợi ích môi trường và khó khăn khi áp dụng.', hint: 'Nêu được ít nhất một rủi ro.' },
      ], rubric: 'Quy trình hợp lý 4đ · Số liệu 3đ · Rủi ro thực tế 3đ', solution: [
        'Thực phẩm thừa: phân loại tại bồn rửa, ủ compost tầng 1, giảm ~30% khối lượng rác đem chôn.',
        'Khó khăn: mùi và thiếu điểm thu gom; cần túi kín và lịch xe hai lần mỗi tuần.',
      ], status: 'Nháp', due: '2026-12-20' },
    ],
    lessonsFull: [
      { id: 'l1', title: 'Chỉ số AQI và phân hạng', topic: 'Ô nhiễm không khí', minutes: 12, status: 'Đã xuất bản',
        outline: ['AQI tính từ gì', 'Ngưỡng 6 mức', 'PM2.5 khác PM10 thế nào', 'Đọc bản tin GreenLesson'],
        body: ['AQI (Air Quality Index) quy đổi nồng độ chất ô nhiễm về một thang điểm để ai cũng đọc được nhanh. Chỉ số càng cao, nguy cơ cho sức khỏe càng lớn.',
          'Đối chiếu chỉ số với các khoảng dưới đây để đọc mức chất lượng không khí.',
          'PM2.5 chui sâu vào phế nang và theo máu đi khắp cơ thể, còn PM10 chủ yếu kích ứng đường hô hấp trên. Vì bụi mịn nguy hiểm hơn, AQI thường lấy giá trị bất lợi nhất trong các chất.',
          'Bản tin GreenLesson hiển thị chỉ số US AQI của 30 đô thị tham chiếu và chuỗi 12 giờ trước – 12 giờ tới. Đây là dữ liệu mô hình, không phải số đo từ trạm mặt đất.'],
        quiz: [
          { q: 'Chỉ số AQI được xây dựng nhằm mục đích gì?', options: ['Quy đổi nồng độ chất ô nhiễm về một thang dễ đọc', 'Đo tốc độ gió', 'Tính lượng mưa', 'Đo tiếng ồn'], answer: 0, explain: 'AQI gộp nhiều chất về một thang điểm để cảnh báo nhanh.' },
          { q: 'Ngưỡng “Kém” trên GreenLesson là', options: ['0–50', '51–100', '101–150', '201–300'], answer: 2, explain: 'Từ 101 đến 150 là Kém, nhóm nhạy cảm nên hạn chế ra ngoài.' },
          { q: 'Vì sao PM2.5 nguy hại hơn PM10?', options: ['Vì hạt lớn hơn', 'Vì chui được vào phế nang và theo máu', 'Vì chỉ xuất hiện trên biển', 'Vì dễ nhìn thấy'], answer: 1, explain: 'Kích thước siêu nhỏ giúp PM2.5 đi sâu vào cơ thể.' },
        ] },
      { id: 'l2', title: 'PM2.5: nguồn và tác động', topic: 'Ô nhiễm không khí', minutes: 10, status: 'Đã xuất bản',
        outline: ['Nguồn giao thông', 'Đốt rơm và làng nghề', 'Nghịch nhiệt', 'Biện pháp giảm phơi nhiễm'],
        body: ['PM2.5 ở các đô thị Việt Nam đến chủ yếu từ xe máy, xe diesel và đốt phụ phẩm nông nghiệp. Nồng độ thường cao nhất từ 19h đến 7h sáng hôm sau.',
          'Hiện tượng nghịch nhiệt tạo lớp không khí ấm chặn phía trên, khiến bụi không tản lên được và dồn sát mặt đất. Vì sáng sớm hay bị nghịch nhiệt, số liệu 6–8h thường xấu nhất.',
          'Giảm phơi nhiễm thực tế: dời giờ tập thể dục ngoài trời, đeo khẩu trang đạt chuẩn khi AQI trên 100, trồng dải cây xanh ven đường.'],
        quiz: [
          { q: 'Nghịch nhiệt ảnh hưởng thế nào tới bụi?', options: ['Giúp bụi tản nhanh', 'Giữ bụi sát mặt đất', 'Không liên quan', 'Làm bụi nặng hơn'], answer: 1, explain: 'Lớp không khí ấm phía trên ngăn bụi bốc lên cao.' },
        ] },
      { id: 'l3', title: 'Chu trình tái chế nhựa', topic: 'Tái chế', minutes: 9, status: 'Nháp',
        outline: ['Thu gom', 'Phân loại theo mã nhựa', 'Nghiền và rửa', 'Hạt nhựa tái sinh'],
        body: ['Nhựa PET (số 1) và HDPE (số 2) là hai loại tái chế dễ nhất. Nhựa trộn nhiều lớp gần như không tái chế được bằng công nghệ phổ thông.',
          'Rửa sạch trước khi bỏ vào thùng quyết định 60% chất lượng lô tái chế: thực phẩm dính làm hỏng cả mẻ nghiền.'],
        quiz: [] },
    ],
    stationConfig: {
      s1: { name: 'Hà Nội', zone: 'Nội thành', model: 'SenseAir S8', threshold: 100, active: true },
      s2: { name: 'Hải Phòng', zone: 'Cảng', model: 'SenseAir S8', threshold: 100, active: true },
      s3: { name: 'Đà Nẵng', zone: 'Ven biển', model: 'Nova Partycl', threshold: 90, active: true },
      s4: { name: 'TP. Hồ Chí Minh', zone: 'Nội thành', model: 'SenseAir S8', threshold: 100, active: true },
      s5: { name: 'Cần Thơ', zone: 'Nông thôn', model: 'Nova Partycl', threshold: 80, active: false },
    },
  };

  let cache = null;

  function defaultDb() {
    return {
      users: [], lessons: [], sensors: [], readings: [], recycleTips: [], exercises: [], submissions: [],
      notifications: [], exercisesFull: [], lessonsFull: [], stationConfig: {},
    };
  }

  function merge(target, patch) {
    const out = Object.assign({}, target);
    Object.keys(patch).forEach(function (k) {
      out[k] = patch[k] && !Array.isArray(patch[k]) && typeof patch[k] === 'object' ? Object.assign({}, target[k] || {}, patch[k]) : patch[k];
    });
    return out;
  }

  // Bộ nhớ đệm của lần trước có thể thiếu collection mới thêm -> bù dữ liệu mẫu cho đúng tên key, không ghi đè bản đã sửa.
  function backfill(db) {
    const out = Object.assign({}, db);
    Object.keys(EXTRA).forEach(function (k) {
      if (out[k] === undefined) out[k] = EXTRA[k];
    });
    return out;
  }

  function load(options) {
    if (cache) return Promise.resolve(cache);
    return new Promise(function (resolve, reject) {
      let stored = null;
      try {
        stored = JSON.parse(localStorage.getItem(DB_KEY) || 'null');
      } catch (error) {
        stored = null;
      }
      if (stored && stored.__seeded === SEED_TAG) {
        cache = backfill(stored);
        resolve(cache);
        return;
      }
      fetch(SEED_PATH)
        .then(function (r) { return r.ok ? r.json() : Promise.reject(new Error('db 404')); })
        .then(function (db) {
          // Khi nâng phiên bản, chỉ thêm bản ghi mẫu mới và giữ các chỉnh sửa cục bộ.
          if (stored && stored.__seeded) {
            cache = backfill(stored);
            Object.keys(db).forEach(function (name) {
              const rows = cache[name] || [];
              const ids = new Set(rows.map(function (row) { return row.id; }));
              cache[name] = rows.concat(db[name].filter(function (row) { return !ids.has(row.id); }));
            });
          } else {
            cache = merge(db, EXTRA);
          }
          cache.__seeded = SEED_TAG;
          localStorage.setItem(DB_KEY, JSON.stringify(cache));
          fetch(MOCK_API_BASE + '/users')
            .then(function (r) { return r.ok ? r.json() : null; })
            .then(function (remoteUsers) {
              if (Array.isArray(remoteUsers) && remoteUsers.length) {
                const localOnly = (cache.users || []).filter(function (u) {
                  return !remoteUsers.some(function (ru) { return ru.id === u.id || (ru.email && ru.email === u.email); });
                });
                cache.users = remoteUsers.concat(localOnly);
                localStorage.setItem(DB_KEY, JSON.stringify(cache));
              }
            })
            .catch(function () {})
            .finally(function () { resolve(cache); });
        })
        .catch(function (error) {
          // Màn quản lý cần báo lỗi thay vì cho sửa trên một kho mẫu thiếu dữ liệu.
          if (options && options.strict) {
            cache = null;
            reject(error);
            return;
          }
          cache = merge(defaultDb(), merge(EXTRA, {
            users: [
              { id: 'u1', name: 'Phạm Hải Đăng', email: '2551261000@e.tlu.edu.vn', role: 'admin', status: 'Hoạt động' },
              { id: 'u2', name: 'Nguyễn Văn Anh Tuấn', email: 'sv2@e.tlu.edu.vn', role: 'teacher', status: 'Hoạt động' },
              { id: 'u3', name: 'Nguyễn Tuấn Việt', email: 'sv1@e.tlu.edu.vn', role: 'student', status: 'Hoạt động' },
            ],
          }));
          resolve(cache);
        });
    });
  }

  // Các thao tác đồng bộ trên nhiều collection chỉ ghi localStorage một lần.
  let inTransaction = false;
  function transaction(change) {
    if (!cache || inTransaction) throw new Error('Kho dữ liệu chưa sẵn sàng.');
    const previous = cache;
    try {
      cache = JSON.parse(JSON.stringify(previous));
      inTransaction = true;
      const result = change();
      if (result && typeof result.then === 'function') throw new Error('Thao tác lưu phải đồng bộ.');
      localStorage.setItem(DB_KEY, JSON.stringify(cache));
      return result;
    } catch (error) {
      cache = previous;
      throw error;
    } finally {
      inTransaction = false;
    }
  }

  function persist() {
    if (inTransaction) return;
    try {
      localStorage.setItem(DB_KEY, JSON.stringify(cache));
    } catch (error) {
      // Hết chỗ lưu thì vẫn chạy trên bộ nhớ, trang không vỡ.
    }
  }

  function uid(prefix) {
    return prefix + Math.random().toString(36).slice(2, 7);
  }

  function list(name) {
    return (cache && cache[name]) || [];
  }

  function find(name, id) {
    return list(name).filter(function (row) { return row.id === id; })[0] || null;
  }

  function create(name, row) {
    const item = Object.assign({ id: uid(name.slice(0, 2)) }, row);
    cache[name] = [item].concat(list(name));
    persist();
    syncRemote('POST', name, null, item);
    return item;
  }

  function update(name, id, patch) {
    cache[name] = list(name).map(function (row) { return row.id === id ? Object.assign({}, row, patch) : row; });
    persist();
    const updated = find(name, id);
    if (updated) syncRemote('PUT', name, id, updated);
    return updated;
  }

  // Bài giảng và trạm cũ có thể thiếu status, vẫn phải giữ lại để khôi phục.
  function archive(name, id, changes) {
    const row = find(name, id);
    if (!row) return null;
    if ('status' in row || ['lessons', 'lessonsFull', 'sensors'].includes(name)) {
      return update(name, id, { ...changes, status: 'Lưu trữ' });
    }
    cache[name] = list(name).filter(function (r) { return r.id !== id; });
    persist();
    return null;
  }

  function remove(name, id) {
    cache[name] = list(name).filter(function (row) { return row.id !== id; });
    persist();
    syncRemote('DELETE', name, id, null);
  }

  function replace(name, rows) {
    cache[name] = rows;
    persist();
  }

  function reset() {
    localStorage.removeItem(DB_KEY);
    cache = null;
    return load();
  }

  function notifications() {
    return list('notifications').slice().sort(function (a, b) { return a.time < b.time ? 1 : -1; });
  }

  function markRead(id) {
    return update('notifications', id, { read: true });
  }

  // Hộp thư demo có thể bị xoá hết nên cần nút nạp lại 5 mẫu gốc.
  function restoreNotifications() {
    cache.notifications = EXTRA.notifications.slice();
    persist();
    return cache.notifications;
  }

  function latestReadings(sensorId) {
    return list('readings').filter(function (r) { return !sensorId || r.sensorId === sensorId; });
  }

  return {
    load: load,
    transaction: transaction,
    list: list,
    find: find,
    create: create,
    update: update,
    archive: archive,
    remove: remove,
    replace: replace,
    reset: reset,
    notifications: notifications,
    markRead: markRead,
    restoreNotifications: restoreNotifications,
    latestReadings: latestReadings,
    DB_KEY: DB_KEY,
    SEED_TAG: SEED_TAG,
  };
})();

window.GLStore = GLStore;
