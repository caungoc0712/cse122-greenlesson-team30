// Kiểm tra nghiệp vụ ghi + kiểm tra hợp lệ biểu mẫu cho 5 màn sinh viên (Mốc 3).
// Chạy: node tests/sv1-write.test.mjs   (Node >= 18, không cần cài thêm gói)
// Cách chạy: nạp js/store.js và js/modules/api-compat.js bằng window/localStorage/fetch giả,
// rồi gọi đúng các hàm mà 5 màn hình gọi. Mỗi dòng OK là một hành vi nghiệp vụ đã kiểm chứng.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let passed = 0;
let failed = 0;

function ok(name, condition, detail) {
  if (condition) {
    passed += 1;
    console.log('  OK   ' + name);
  } else {
    failed += 1;
    console.log('  FAIL ' + name + (detail ? ' -> ' + JSON.stringify(detail) : ''));
  }
}

async function throws(name, fn, match) {
  try {
    const value = await fn();
    failed += 1;
    console.log('  FAIL ' + name + ' -> không lỗi như mong đợi, nhận được ' + JSON.stringify(value));
    return null;
  } catch (error) {
    const text = (error && error.message ? error.message : String(error));
    const hit = !match || text.indexOf(match) >= 0 || JSON.stringify(error.errors || {}).indexOf(match) >= 0;
    if (hit) {
      passed += 1;
      console.log('  OK   ' + name + ' (' + text + ')');
    } else {
      failed += 1;
      console.log('  FAIL ' + name + ' -> sai thông báo: ' + text);
    }
    return error;
  }
}

/* ---------- môi trường giả cho tầng dữ liệu ---------- */

const state = { session: null };
const backing = new Map();
const localStorage = {
  getItem: (key) => (backing.has(key) ? backing.get(key) : null),
  setItem: (key, value) => { backing.set(key, String(value)); },
  removeItem: (key) => { backing.delete(key); },
};
const window = {
  GLShell: {
    root: '',
    user: () => state.session,
  },
  localStorage: localStorage,
};
window.window = window;

async function fetchShim(url) {
  const file = path.join(ROOT, String(url).replace(/^\/+/, ''));
  try {
    const text = readFileSync(file, 'utf8');
    return { ok: true, json: () => JSON.parse(text) };
  } catch (error) {
    return { ok: false, status: 404, json: () => ({}) };
  }
}

function loadScript(relative) {
  const source = readFileSync(path.join(ROOT, relative), 'utf8');
  // window/localStorage/fetch truyền vào làm tham số để script IIFE chạy y như trên trình duyệt.
  const run = new Function('window', 'localStorage', 'fetch', source + '\n//# sourceURL=' + relative);
  run(window, localStorage, fetchShim);
}

loadScript('js/store.js');
loadScript('js/modules/api-compat.js');

const GLStore = window.GLStore;
const api = window.GreenLessonAPI;
const STUDENT = { id: 'u3', name: 'Nguyễn Tuấn Việt', role: 'student' };
const TEACHER = { id: 'u2', name: 'Nguyễn Văn Anh Tuấn', role: 'teacher' };
const iso = (offsetHours) => new Date(Date.now() + offsetHours * 3600 * 1000).toISOString();

await GLStore.load();

/* ---------- 1. màn 7 · bản nháp bài tập ---------- */
console.log('\n[1] saveDraft / getDrafts / deleteDraft (màn 7)');
state.session = STUDENT;
ok('API đã nạp đủ hàm ghi mới', ['saveDraft', 'getDrafts', 'deleteDraft', 'saveSimResult', 'saveLessonProgress',
  'createReadingRequest', 'approveReadingRequest', 'saveStudyGoal'].every((key) => typeof api[key] === 'function'));

const draftA = await api.saveDraft({
  userId: 'u3', exerciseId: 'e1', step: 1,
  answers: { e1_s1: 'Ngày 1 AQI 128, ngày 2 AQI 140.', e1_s2: '' },
});
ok('Lưu nháp tạo bản ghi có id', Boolean(draftA && draftA.id), draftA);
ok('Đếm số ô đã viết (filled = 1)', draftA.filled === 1, draftA.filled);
ok('Ô rỗng không bị loại khỏi bản ghi', Object.keys(draftA.answers).length === 2);

const draftB = await api.saveDraft({
  userId: 'u3', exerciseId: 'e1', step: 2,
  answers: { e1_s1: 'Ngày 1 AQI 128 (Kém), ngày 2 AQI 140 (Kém), ngày 3 AQI 96.', e1_s2: 'Trung bình.' },
});
ok('Lưu lần 2 cập nhật cùng bản ghi, không tạo bản mới', draftA.id === draftB.id, { a: draftA.id, b: draftB.id });
ok('Bản ghi phản hồi nội dung sửa', draftB.answers.e1_s2 === 'Trung bình.');
ok('Nháp của bài khác là bản ghi riêng', (await api.saveDraft({ userId: 'u3', exerciseId: 'e2', answers: { e2_pick: 'Nhựa PET dùng một lần ở ký túc xá.' } })).exerciseId === 'e2');
ok('getDrafts trả đúng tài khoản, mới nhất trước', (await api.getDrafts('u3')).map((r) => r.exerciseId).join(',') === 'e2,e1');
await throws('Ô trả lời > 2000 ký tự bị chặn', () => api.saveDraft({ userId: 'u3', exerciseId: 'e1', answers: { s: 'a'.repeat(2001) } }), '2000');
await throws('Nháp rỗng hoàn toàn bị chặn', () => api.saveDraft({ userId: 'u3', exerciseId: 'e1', answers: {} }), 'Chưa có câu trả lời');
await throws('Không lưu được nháp cho tài khoản khác', () => api.saveDraft({ userId: 'u1', exerciseId: 'e1', answers: { s: 'x' } }), 'Không có quyền');
await throws('Chưa đăng nhập thì không lưu được', () => { const keep = state.session; state.session = null; return api.saveDraft({ userId: 'u3', exerciseId: 'e1', answers: { s: 'x' } }).finally(() => { state.session = keep; }); }, 'Chưa đăng nhập');
ok('validateAnswer báo thiếu ký tự theo minChars', api.validateAnswer('ngắn', { minChars: 20 }).ok === false);
ok('validateAnswer chấp nhận nội dung đủ dài', api.validateAnswer('Một câu trả lời đủ dài cho bước này.', { minChars: 20 }).ok === true);

/* ---------- 2. màn 8 · kết quả mô phỏng ---------- */
console.log('\n[2] saveSimResult / getSimResults (màn 8)');
const sim1 = await api.saveSimResult({ userId: 'u3', score: 62, correct: 7, attempts: 9, roundSize: 8, mistakes: [{ name: 'Pin', chosen: 'Tái chế', right: 'Nguy hại' }] });
ok('Lưu kết quả mô phỏng tạo bản ghi', Boolean(sim1.id) && sim1.score === 62, sim1);
ok('Tự tính độ chính xác (7/9 = 78%)', sim1.accuracy === 78, sim1.accuracy);
await api.saveSimResult({ userId: 'u3', score: 80, correct: 8, attempts: 8, roundSize: 8, mistakes: [] });
ok('Danh sách xếp theo thời gian giảm dần', (await api.getSimResults('u3'))[0].score === 80);
ok('Không lộ kết quả của sinh viên khác', (await api.getSimResults('u3')).every((r) => r.userId === 'u3'));
await throws('Số lượt thả nhỏ hơn số món đúng bị chặn', () => api.saveSimResult({ userId: 'u3', score: 50, correct: 8, attempts: 3, roundSize: 8 }), 'lượt thả');
await throws('Điểm ngoài khoảng 0-200 bị chặn', () => api.saveSimResult({ userId: 'u3', score: 900, correct: 1, attempts: 1, roundSize: 8 }), 'Điểm');
for (let i = 0; i < 24; i += 1) await api.saveSimResult({ userId: 'u3', score: i, correct: 1, attempts: 1, roundSize: 8 });
ok('Chỉ giữ 20 vòng gần nhất', (await api.getSimResults('u3')).length === 20, (await api.getSimResults('u3')).length);

const setup = await api.getSimSetup();
ok('getSimSetup có bin.name để sim.js vẽ nút', setup.bins.every((b) => typeof b.name === 'string' && b.name.length > 0), setup.bins.map((b) => b.name));
ok('getSimSetup có item.name để vẽ khay rác', setup.items.every((i) => typeof i.name === 'string' && i.name.length > 0), setup.items.map((i) => i.name).slice(0, 3));
ok('Mỗi món rác trỏ về một thùng hợp lệ', setup.items.every((i) => setup.bins.some((b) => b.id === i.bin)));

/* ---------- 3. màn 5 · tiến độ học ---------- */
console.log('\n[3] saveLessonProgress / getLessonProgress (màn 5)');
const p1 = await api.saveLessonProgress({ userId: 'u3', lessonId: 'l1', read: ['l1-1', 'l1-2'], total: 4, quiz: null, done: false });
ok('Lưu tiến độ theo bài giảng', p1.readCount === 2 && p1.total === 4, p1);
const p2 = await api.saveLessonProgress({ userId: 'u3', lessonId: 'l1', read: ['l1-1', 'l1-2', 'l1-3', 'l1-4'], total: 4, quiz: { correct: 3, total: 3 }, done: true });
ok('Cập nhật cùng bản ghi khi đọc thêm mục', p1.id === p2.id, { a: p1.id, b: p2.id });
ok('Đánh dấu hoàn thành lưu mốc thời gian', Boolean(p2.completedAt) && p2.done === true);
ok('Lưu điểm quiz kèm tiến độ', p2.quiz.correct === 3 && p2.quiz.total === 3);
ok('getLessonProgress(lessonId) trả đúng bài', (await api.getLessonProgress('u3', 'l1')).readCount === 4);
ok('Bỏ đánh dấu hoàn thành xoá mốc thời gian', (await api.saveLessonProgress({ userId: 'u3', lessonId: 'l1', read: ['l1-1', 'l1-2', 'l1-3', 'l1-4'], total: 4, done: false })).completedAt === null);
await throws('Số mục đã đọc vượt tổng số mục bị chặn', () => api.saveLessonProgress({ userId: 'u3', lessonId: 'l1', read: ['a', 'b', 'c'], total: 2 }), 'vượt tổng số mục');
await throws('Số câu đúng vượt số câu quiz bị chặn', () => api.saveLessonProgress({ userId: 'u3', lessonId: 'l1', read: ['a'], total: 4, quiz: { correct: 5, total: 3 } }), 'vượt số câu');
await throws('Chưa đọc mục nào không thể đánh dấu hoàn thành', () => api.saveLessonProgress({ userId: 'u3', lessonId: 'l2', read: [], total: 3, done: true }), 'đọc xong');
await throws('Tiến độ chỉ ghi cho chính mình', () => api.saveLessonProgress({ userId: 'u2', lessonId: 'l1', read: ['a'], total: 4 }), 'Không có quyền');

/* ---------- 4. màn 6 · điểm đo sinh viên gửi, giảng viên duyệt ---------- */
console.log('\n[4] createReadingRequest / update / delete / approve (màn 6)');
const requestTime = iso(-30);
const readingsBefore = (await api.getStationReadings({})).length;
const request = await api.createReadingRequest({
  userId: 'u3', sensorId: 's3', time: requestTime, aqi: 88, pm25: 21, cod: null,
  note: 'Trạm ven biển thiếu dữ liệu buổi tối, em đo tay tại khách sạn.',
});
ok('Gửi điểm đo tạo bản ghi chờ duyệt', request.status === 'Chờ duyệt' && request.userId === 'u3', request);
ok('Bản ghi lưu tên trạm để bảng hiển thị', typeof request.station === 'string' && request.station.length > 0, request.station);
ok('Sinh viên chưa tự đẩy vào bảng số liệu', (await api.getStationReadings({})).length === readingsBefore);
ok('Có thông báo cho giảng viên', GLStore.notifications().some((n) => n.title.indexOf('chờ duyệt') >= 0));
await throws('Gửi trùng trạm + thời gian bị chặn', () => api.createReadingRequest({ userId: 'u3', sensorId: 's3', time: iso(-29.5), aqi: 90, note: 'Một lý do đủ dài cho điểm đo.' }), 'chờ duyệt');
await throws('Thời gian ở tương lai bị chặn', () => api.createReadingRequest({ userId: 'u3', sensorId: 's3', time: iso(5), aqi: 90, note: 'Lý do đủ dài cho điểm đo này.' }), 'tương lai');
await throws('Lý do quá ngắn bị chặn', () => api.createReadingRequest({ userId: 'u3', sensorId: 's3', time: iso(-40), aqi: 90, note: 'ngắn' }), 'tối thiểu 10');
await throws('AQI ngoài khoảng bị chặn', () => api.createReadingRequest({ userId: 'u3', sensorId: 's3', time: iso(-41), aqi: 900, note: 'Lý do đủ dài cho điểm đo này.' }), 'AQI');
await throws('Trạm không tồn tại bị chặn', () => api.createReadingRequest({ userId: 'u3', sensorId: 's9', time: iso(-42), aqi: 40, note: 'Lý do đủ dài cho điểm đo này.' }), 'không tồn tại');

const edited = await api.updateReadingRequest(request.id, { sensorId: 's3', time: requestTime, aqi: 92, pm25: 24, cod: null, note: 'Đã hiệu lại theo ứng dụng quan trắc.' }, 'u3');
ok('Sửa bản chờ duyệt giữ nguyên id', edited.id === request.id && edited.aqi === 92, edited);
await throws('Sửa như tài khoản khác bị chặn', () => api.updateReadingRequest(request.id, { sensorId: 's3', time: requestTime, aqi: 1, note: 'Lý do đủ dài cho điểm đo này.' }, 'u1'), 'Không có quyền');
await throws('Sinh viên không tự duyệt được', () => api.approveReadingRequest(request.id, 'u3'), 'Chỉ giảng viên');

state.session = TEACHER;
const reading = await api.approveReadingRequest(request.id, 'u2');
ok('Giảng viên duyệt thì điểm đo vào bảng readings', Boolean(reading) && reading.aqi === 92, reading && { id: reading.id, aqi: reading.aqi });
ok('Bảng số liệu tăng đúng một điểm đo', (await api.getStationReadings({})).length === readingsBefore + 1);
const afterApprove = (await api.getReadingRequests('u3'))[0];
ok('Bản gửi chuyển sang Đã duyệt và liên kết tới reading', afterApprove.status === 'Đã duyệt' && afterApprove.readingId === reading.id, afterApprove);
ok('Duyệt xong có thông báo cho sinh viên', GLStore.notifications().some((n) => n.title.indexOf('Điểm đo đã duyệt') === 0));
await throws('Không sửa được bản đã duyệt', () => { state.session = STUDENT; return api.updateReadingRequest(request.id, { sensorId: 's3', time: requestTime, aqi: 5, note: 'Lý do đủ dài cho điểm đo này.' }, 'u3'); }, 'không sửa được');
await throws('Không rút được bản đã duyệt', () => api.deleteReadingRequest(request.id, 'u3'), 'không rút được');

const second = await api.createReadingRequest({ userId: 'u3', sensorId: 's1', time: iso(-50), aqi: 121, note: 'Cuối giờ tan tầm em thấy khói mù dày ở ngã tư.' });
state.session = TEACHER;
await api.rejectReadingRequest(second.id, 'Số liệu không có ảnh chứng minh.');
state.session = STUDENT;
ok('Từ chối có ghi lý do', (await api.getReadingRequests('u3')).filter((r) => r.id === second.id)[0].reviewNote.length > 0);
ok('Từ chối có thông báo kèm lý do', GLStore.notifications().some((n) => n.title.indexOf('Điểm đo bị từ chối') === 0 && n.body.indexOf('ảnh chứng minh') >= 0));
await throws('Không sửa được bản bị từ chối', () => api.updateReadingRequest(second.id, { sensorId: 's1', time: iso(-50), aqi: 121, note: 'Một lý do khác đủ dài.' }, 'u3'), 'không sửa được');
const third = await api.createReadingRequest({ userId: 'u3', sensorId: 's4', time: iso(-60), aqi: 74, note: 'Đo tay bằng cảm biến cá nhân buổi sáng.' });
ok('Rút bản đang chờ duyệt', (await api.deleteReadingRequest(third.id, 'u3')) === true && (await api.getReadingRequests('u3')).every((r) => r.id !== third.id));

/* ---------- 5. màn 4 · mục tiêu tuần ---------- */
console.log('\n[5] saveStudyGoal / getStudyGoal (màn 4)');
const goal = await api.saveStudyGoal({ userId: 'u3', weeklyMinutes: 120, lessons: 2, note: 'Xong bài giảng AQI trước 30/12.' });
ok('Lưu mục tiêu vào tài khoản', goal.weeklyMinutes === 120 && goal.lessons === 2, goal);
ok('Đọc lại được mục tiêu vừa lưu', (await api.getStudyGoal('u3')).note === 'Xong bài giảng AQI trước 30/12.');
ok('Tài khoản khác chưa có mục tiêu riêng', (await api.getStudyGoal('u2')) === null);
await throws('Số phút dưới ngưỡng bị chặn', () => api.saveStudyGoal({ userId: 'u3', weeklyMinutes: 5, lessons: 1 }), '15 đến 600');
await throws('Số bài vượt thực tế bị chặn', () => api.saveStudyGoal({ userId: 'u3', weeklyMinutes: 60, lessons: 30 }), '1 đến 10');
await throws('Ghi chú quá dài bị chặn', () => api.saveStudyGoal({ userId: 'u3', weeklyMinutes: 60, lessons: 1, note: 'x'.repeat(150) }), '120 ký tự');
await throws('Không lưu mục tiêu cho tài khoản khác', () => api.saveStudyGoal({ userId: 'u1', weeklyMinutes: 60, lessons: 1 }), 'Không có quyền');

/* ---------- 6. nộp bài: xoá nháp + phát thông báo ---------- */
console.log('\n[6] submitExercise ràng buộc dữ liệu giữa các màn');
const before = (await api.getSubmissions('u3')).length;
const notificationsBefore = GLStore.notifications().length;
const submitted = await api.submitExercise({ userId: 'u3', exerciseId: 'e1', answers: { e1_s1: 'Ba ngày lần lượt 128/140/96.', e1_s2: 'Kém, Kém, Trung bình.', e1_s3: 'Dời giờ tập thể dục và đeo khẩu trang đạt chuẩn.' } });
const stored = (await api.getSubmissions('u3')).filter((row) => row.exerciseId === 'e1')[0];
ok('Bản nộp lưu trạng thái Chờ chấm kèm mốc nộp', submitted.status === 'Chờ chấm' && stored.status === 'Chờ chấm' && Boolean(stored.submittedAt), stored && stored.status);
ok('Nội dung trả lời được lưu nguyên vẹn', stored.answers.e1_s1.indexOf('128/140/96') >= 0);
ok('Số bản nộp của sinh viên không giảm', (await api.getSubmissions('u3')).length >= before);
ok('Nháp của bài vừa nộp bị xoá', (await api.getDrafts('u3')).every((r) => r.exerciseId !== 'e1'));
ok('Có thông báo ghi nhận bài nộp', GLStore.notifications().length === notificationsBefore + 1);
await throws('Nộp bài rỗng bị chặn', () => api.submitExercise({ userId: 'u3', exerciseId: 'e2', answers: null }), 'Chưa có câu trả lời');
await throws('Không nộp thay người khác', () => api.submitExercise({ userId: 'u1', exerciseId: 'e2', answers: { a: 'Nội dung đủ dài cho bước này.' } }), 'Không có quyền');

/* ---------- 7. bộ kiểm tra hợp lệ dùng chung ---------- */
console.log('\n[7] validateReading / validateReadingRequest / validateStudyGoal trả về theo từng ô');
const bad = api.validateReading({ sensorId: '', time: '', aqi: 900, pm25: -1, cod: 300 });
ok('Báo lỗi đủ 5 ô nhập', Object.keys(bad.errors).length === 5, bad.errors);
ok('AQI hợp lệ thì không báo lỗi', api.validateReading({ sensorId: 's1', time: iso(-2), aqi: 120, pm25: 40, cod: 20 }).ok === true);
const badRequest = api.validateReadingRequest({ sensorId: 's1', time: iso(9), aqi: 120, note: '' });
ok('Ô thời gian + ô lý do đều có lỗi riêng', Boolean(badRequest.errors.time) && Boolean(badRequest.errors.note), badRequest.errors);
const badGoal = api.validateStudyGoal({ weeklyMinutes: 9999, lessons: 0, note: 'y'.repeat(200) });
ok('Mục tiêu báo lỗi cả 3 ô', Object.keys(badGoal.errors).length === 3, Object.keys(badGoal.errors));

/* ---------- 8. reset ---------- */
console.log('\n[8] resetLocalData dọn cả dữ liệu ghi mới');
api.resetLocalData();
ok('Xoá nháp', (await api.getDrafts('u3')).length === 0);
ok('Xoá kết quả mô phỏng', (await api.getSimResults('u3')).length === 0);
ok('Xoá tiến độ học', (await api.getLessonProgress('u3')).length === 0);
ok('Xoá điểm đo chờ duyệt', (await api.getReadingRequests('u3')).length === 0);
ok('Xoá mục tiêu tuần', (await api.getStudyGoal('u3')) === null);

console.log('\n' + passed + ' kiểm tra đạt, ' + failed + ' kiểm tra lỗi.');
process.exit(failed ? 1 : 0);
