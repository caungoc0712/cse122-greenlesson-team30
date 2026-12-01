<<<<<<< HEAD
// Sinh bộ wireframe SVG (lo-fi) cho GreenLesson – Mốc 1.
// Chạy: node design/generate-wireframes.mjs
import fs from 'node:fs';
import path from 'node:path';

const OUT = path.join(import.meta.dirname, 'wireframes');
fs.mkdirSync(OUT, { recursive: true });

const W = 1440;
const H = 1024;
const ink = '#111827';
const muted = '#6b7280';
const line = '#9ca3af';
const soft = '#f3f4f6';
const soft2 = '#eef2f7';

let ACTIVE_ID = 0;
const ACTIVE = {
  '04': 0, '05': 1, '06': 3, '07': 2, '08': 4,
  '09': 0, '10': 1, '11': 2, '12': 3, '13': 4,
  '14': 0, '15': 1, '16': 2,
};

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function t(x, y, s, o = {}) {
  return '<text x="' + x + '" y="' + y + '" font-size="' + (o.fs || 14) + '" font-weight="' + (o.weight || '400') + '" fill="' + (o.fill || '#374151') + '" text-anchor="' + (o.anchor || 'start') + '">' + esc(s) + '</text>';
}

function l(x1, y1, x2, y2, o = {}) {
  return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + (o.stroke || line) + '" ' + (o.dash ? 'stroke-dasharray="4 4"' : '') + '/>';
}

function b(x, y, w, h, label = '', o = {}) {
  let s = '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + (o.rx == null ? 8 : o.rx) + '" fill="' + (o.fill || '#f9fafb') + '" stroke="' + (o.stroke || line) + '" ' + (o.dash ? 'stroke-dasharray="6 4"' : '') + '/>';
  if (label) {
    const lines = String(label).split('\n');
    const fs2 = o.fs || 13;
    const lh = fs2 + 6;
    const cx = o.align === 'left' ? x + 14 : x + w / 2;
    const anchor = o.align === 'left' ? 'start' : 'middle';
    const y0 = y + h / 2 - ((lines.length - 1) * lh) / 2 + fs2 * 0.36;
    lines.forEach((ln, i) => { s += t(cx, y0 + i * lh, ln, { fs: fs2, anchor: anchor, fill: o.color || '#4b5563' }); });
  }
  return s;
}

function table(x, y, w, cols, rows, rh = 34) {
  let s = '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="32" fill="' + soft + '" stroke="#e5e7eb"/>';
  let cx = x;
  cols.forEach((c) => { s += t(cx + 10, y + 21, c.label, { fs: 12, weight: '700', fill: muted }); cx += c.w * w; });
  rows.forEach((r, ri) => {
    const ry = y + 32 + ri * rh;
    s += '<rect x="' + x + '" y="' + ry + '" width="' + w + '" height="' + rh + '" fill="#ffffff" stroke="#e5e7eb"/>';
    let cxx = x;
    r.forEach((cell, ci) => { s += t(cxx + 10, ry + 22, cell, { fs: 12 }); cxx += cols[ci].w * w; });
  });
  return s;
}

function kpis(x, y, w, items, h = 100) {
  const g = 16;
  const cw = (w - g * (items.length - 1)) / items.length;
  return items.map((it, i) => b(x + i * (cw + g), y, cw, h, it, { fs: 13 })).join('');
}

function chart(x, y, w, h) {
  let s = b(x, y, w, h, '');
  const px = x + 54;
  const py = y + 20;
  const pw = w - 84;
  const ph = h - 76;
  const bands = ['0–50 Tốt', '51–100 TB', '101–150 Kém', '151–200 Xấu', '201+ Nguy hại'];
  const bh = ph / 5;
  bands.forEach((lb, i) => {
    s += '<rect x="' + px + '" y="' + (py + i * bh) + '" width="' + pw + '" height="' + bh + '" fill="' + (i % 2 ? '#f9fafb' : soft) + '" stroke="#e5e7eb"/>';
    s += t(px - 8, py + i * bh + bh / 2 + 4, lb, { fs: 10, anchor: 'end', fill: muted });
  });
  const vals = [0.62, 0.55, 0.68, 0.72, 0.4, 0.47, 0.3];
  const pts = vals.map((v, i) => (px + (i / (vals.length - 1)) * pw) + ',' + (py + (1 - v) * ph)).join(' ');
  s += '<polyline points="' + pts + '" fill="none" stroke="#374151" stroke-width="2"/>';
  s += l(px, py + ph, px + pw, py + ph) + l(px, py, px, py + ph);
  s += t(x + 14, y + h - 20, 'Biểu đồ Canvas: AQI theo giờ · dải màu phân hạng · tooltip điểm đang trỏ', { fs: 12, fill: muted });
  return s;
}

const NAV = {
  guest: ['Trang chủ', 'Bản tin', 'Cẩm nang tái chế', 'Đăng nhập'],
  student: ['Hôm nay', 'Bài giảng', 'Bài tập', 'Cảm biến', 'Tái chế', 'Điểm'],
  teacher: ['Dashboard', 'Bài giảng', 'Trạm', 'Bài tập', 'Chấm điểm'],
  admin: ['Dashboard', 'Người dùng', 'Duyệt tái chế', 'Cài đặt'],
};

const SIDEBAR = {
  student: ['Hôm nay', 'Bài giảng', 'Bài tập', 'Dashboard cảm biến', 'Cẩm nang tái chế', 'Điểm của tôi'],
  teacher: ['Dashboard', 'Quản lý bài giảng', 'Quản lý trạm', 'Tạo bài tập', 'Chấm điểm'],
  admin: ['Dashboard', 'Quản lý người dùng', 'Duyệt tái chế', 'Cài đặt'],
};

function chrome(role) {
  let s = '<rect x="0" y="0" width="' + W + '" height="72" fill="#ffffff"/>' + l(0, 72, W, 72);
  s += b(24, 20, 34, 32, '', { fill: soft2, rx: 6 });
  s += t(68, 42, 'GreenLesson', { fs: 17, weight: '700', fill: ink });
  let nx = 220;
  NAV[role].forEach((item) => {
    s += t(nx, 42, item, { fs: 13, fill: muted });
    nx += item.length * 8 + 34;
  });
  const roleLabel = { guest: 'Khách', student: 'Sinh viên', teacher: 'Giảng viên', admin: 'Quản trị' }[role];
  s += b(W - 230, 22, 112, 28, roleLabel, { fs: 12, fill: soft, rx: 14 });
  s += '<circle cx="' + (W - 70) + '" cy="36" r="16" fill="' + soft2 + '" stroke="' + line + '"/>';

  let cx = 48;
  if (role !== 'guest') {
    s += '<rect x="0" y="72" width="240" height="' + (H - 72) + '" fill="#f8fafc"/>' + l(240, 72, 240, H);
    SIDEBAR[role].forEach((it, i) => {
      const sy = 110 + i * 48;
      const on = i === ACTIVE_ID;
      s += b(16, sy, 208, 38, '', { fill: on ? soft2 : '#ffffff', stroke: '#e5e7eb' });
      s += t(32, sy + 24, it, { fs: 13, fill: on ? ink : muted, weight: on ? '600' : '400' });
    });
    cx = 280;
  }
  return { svg: s, cx: cx, cw: W - cx - 48 };
}

function svgWrap(w, h, body) {
  return '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '" font-family="Arial, Helvetica, sans-serif">\n<rect width="' + w + '" height="' + h + '" fill="#ffffff"/>\n' + body + '\n</svg>';
}

function page(opts) {
  const ch = chrome(opts.role);
  let body = t(ch.cx, 116, opts.title, { fs: 22, weight: '700', fill: ink });
  body += t(ch.cx, 140, 'Wireframe lo-fi · ' + opts.note, { fs: 12, fill: muted });
  body += opts.body(ch.cx, 164, ch.cw);
  body += t(ch.cx, H - 24, 'Trạng thái cần thể hiện: Đang tải · Rỗng · Thành công · Lỗi (và trạng thái nghiệp vụ riêng nếu có)', { fs: 12, fill: muted });
  return svgWrap(W, H, ch.svg + body);
}

const screens = [];

// 01 – Trang chủ / Course Overview
screens.push({ file: '01-index.svg', build: () => page({ role: 'guest', title: '01 · Trang chủ / Course Overview', note: 'màn Khách · mô hình 3D môi trường + lọc bản tin tương tác', body: (x, y, w) => {
  let s = b(x, y, w, 172, 'Hero: Giới thiệu môn Khoa học môi trường\nNút: Đăng nhập · Xem bản tin · Cẩm nang tái chế\n(ảnh minh họa môi trường)');
  s += t(x, y + 208, 'Lộ trình học 4 chặng', { fs: 16, weight: '700', fill: ink });
  const g = 16;
  const cw = (w - g * 3) / 4;
  ['Chặng 1\nÔ nhiễm môi trường', 'Chặng 2\nSinh thái', 'Chặng 3\nBiến đổi khí hậu', 'Chặng 4\nTái chế & giải pháp'].forEach((lb, i) => { s += b(x + i * (cw + g), y + 222, cw, 88, lb); });

  // Mô hình môi trường tương tác (SVG isometric + kịch bản + thanh trượt)
  s += t(x, y + 346, 'Mô hình môi trường tương tác (SVG isometric)', { fs: 16, weight: '700', fill: ink });
  const my = y + 360;
  const mh = 244;
  const sw = Math.round(w * 0.58);
  const cw2 = w - sw - 20;
  const cx2 = x + sw + 20;
  s += b(x, my, sw, mh, '', { fill: '#f8fafc' });
  s += t(x + 16, my + 24, 'Kéo/kê chuột để nghiêng · bấm điểm + để xem giải thích', { fs: 11, fill: muted });
  const mx = x + sw / 2;
  const mcY = my + 132;
  s += '<polygon points="' + mx + ',' + (mcY - 74) + ' ' + (mx + 160) + ',' + mcY + ' ' + mx + ',' + (mcY + 74) + ' ' + (mx - 160) + ',' + mcY + '" fill="' + soft2 + '" stroke="' + line + '" stroke-dasharray="5 4"/>';
  s += t(mx, mcY - 86, 'Nhà máy · đường · sông · trạm đo · rừng cây', { fs: 11, fill: muted, anchor: 'middle' });
  [['Nhà máy', mx - 46, mcY - 8], ['Trạm đo', mx + 34, mcY - 22], ['Dòng sông', mx, mcY + 44], ['Rừng cây', mx - 104, mcY + 26]].forEach((hp) => {
    s += '<circle cx="' + hp[1] + '" cy="' + hp[2] + '" r="13" fill="#ffffff" stroke="' + ink + '"/>';
    s += t(hp[1], hp[2] + 4, '+', { fs: 13, weight: '700', fill: ink, anchor: 'middle' });
    s += t(hp[1], hp[2] + 30, hp[0], { fs: 10, fill: muted, anchor: 'middle' });
  });
  s += t(x + 16, my + mh - 14, 'Điểm + đang chọn → tiêu đề + mô tả hiển thị ngay dưới mô hình', { fs: 11, fill: muted });

  const tabW = (cw2 - 8) / 3;
  ['Hài hòa', 'Ô nhiễm', 'Giải pháp'].forEach((lb, i) => {
    s += b(cx2 + i * (tabW + 4), my + 14, tabW, 30, lb, { fs: 12, rx: 15, fill: i === 0 ? soft2 : '#ffffff', color: ink });
  });
  [['Công suất nhà máy', 40], ['Lưu lượng xe', 50], ['Độ che phủ rừng', 45]].forEach((row, i) => {
    const ry = my + 62 + i * 40;
    s += t(cx2, ry, row[0], { fs: 12, fill: ink });
    s += t(cx2 + cw2, ry, row[1] + '%', { fs: 12, weight: '700', anchor: 'end', fill: ink });
    s += l(cx2, ry + 16, cx2 + cw2, ry + 16, { stroke: '#d1d5db' });
    s += '<circle cx="' + (cx2 + cw2 * (row[1] / 100)) + '" cy="' + (ry + 16) + '" r="6" fill="#ffffff" stroke="' + ink + '"/>';
  });
  s += l(cx2, my + 190, cx2 + cw2, my + 190, { dash: true });
  s += t(cx2, my + 210, 'AQI ước tính 63 · Trung bình', { fs: 12, weight: '700', fill: ink });
  s += t(cx2, my + 228, 'PM2.5 23 µg/m³ · COD 29 mg/L', { fs: 11, fill: muted });
  s += t(cx2, my + 242, 'Mô phỏng tham khảo, không phải số liệu quan trắc', { fs: 10, fill: muted });

  s += t(x, y + 638, 'Bản tin ô nhiễm mới nhất (từ API readings)', { fs: 16, weight: '700', fill: ink });
  let chipX = x;
  [['Tất cả', true], ['Tốt', false], ['Trung bình', false], ['Kém', false], ['Xấu', false], ['Nguy hại', false]].forEach((chip) => {
    const chipW = String(chip[0]).length * 6.4 + 24;
    s += b(chipX, y + 650, chipW, 24, chip[0], { fs: 11, rx: 12, fill: chip[1] ? soft2 : '#ffffff', color: chip[1] ? ink : muted });
    chipX += chipW + 8;
  });
  const cw3 = (w - 32) / 3;
  ['Trạm Cầu Giấy · AQI 121 · Kém', 'Trạm Hà Đông · AQI 88 · Trung bình', 'Trạm Long Biên · AQI 75 · Trung bình'].forEach((lb, i) => { s += b(x + i * (cw3 + 16), y + 680, cw3, 128, lb); });
  return s;
} }) });

// 02 – Air Quality News
screens.push({ file: '02-visitor-air-quality-news.svg', build: () => page({ role: 'guest', title: '02 · Bản tin ô nhiễm (Air Quality News)', note: 'tooltip ngưỡng là điểm nhấn trực quan', body: (x, y, w) => {
  let s = t(x, y, 'Bảng ngưỡng AQI theo quy chuẩn (tra cứu nhanh)', { fs: 15, weight: '700', fill: ink });
  const bands = [['0–50', 'Tốt'], ['51–100', 'Trung bình'], ['101–150', 'Kém'], ['151–200', 'Xấu'], ['201+', 'Nguy hại']];
  const bw = (w - 40) / 5;
  bands.forEach((pair, i) => { s += b(x + i * (bw + 10), y + 14, bw, 84, pair[0] + '\n' + pair[1], { fs: 12 }); });
  s += b(x, y + 118, 210, 34, 'Khu vực: Tất cả ▾', { fs: 12 });
  s += b(x + 222, y + 118, 180, 34, 'Thời gian: 24 giờ ▾', { fs: 12 });
  s += t(x, y + 196, 'Danh sách tin — mỗi chỉ số có ⓘ tooltip: ngưỡng an toàn · đơn vị · ý nghĩa', { fs: 14, weight: '700', fill: ink });
  for (let i = 0; i < 3; i++) {
    s += b(x, y + 212 + i * 140, w, 128, '', { align: 'left' });
    s += t(x + 16, y + 244 + i * 140, 'Tin ' + (i + 1) + ': Chỉ số AQI 128 — khu vực Cầu Giấy ⓘ', { fs: 14, weight: '600', fill: ink });
    s += t(x + 16, y + 272 + i * 140, 'Đo lúc 08:00 27/11 · Nguồn: trạm cảm biến · tooltip hiện khi hover hoặc focus bàn phím', { fs: 12, fill: muted });
  }
  return s;
} }) });

// 03 – Recycle Guide
screens.push({ file: '03-visitor-recycle-guide.svg', build: () => page({ role: 'guest', title: '03 · Cẩm nang tái chế (Recycle Guide)', note: 'màn Khách · chỉ đọc dữ liệu đã duyệt', body: (x, y, w) => {
  let s = b(x, y, w, 46, 'Tìm kiếm: nhựa, pin, giấy, thủy tinh...', { align: 'left', fs: 13 });
  const g = 16;
  const cw = (w - 2 * g) / 3;
  const tips = [
    'Nhựa\nLàm sạch → Phân loại → Tái chế hạt\nKhả thi: Cao',
    'Giấy\nThu gom → Loại tạp chất → Nghiền bột\nKhả thi: Cao',
    'Kim loại\nPhân loại → Nấu chảy → Đúc\nKhả thi: Trung bình',
    'Pin & ắc quy\nThu gom riêng → Xử lý chuyên dụng\nKhả thi: Thấp (nguy hại)',
    'Thủy tinh\nRửa → Nghiền → Nấu chảy\nKhả thi: Cao',
    'Hữu cơ\nỦ compost → Phân bón\nKhả thi: Cao',
  ];
  tips.forEach((lb, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    s += b(x + col * (cw + g), y + 62 + row * 216, cw, 200, lb, { fs: 13 });
  });
  s += t(x, y + 514, 'Bấm thẻ → mở accordion quy trình chi tiết (JS)', { fs: 12, fill: muted });
  return s;
} }) });

// 04 – Student dashboard
screens.push({ file: '04-student-dashboard.svg', build: () => page({ role: 'student', title: '04 · Dashboard sinh viên', note: 'KPI + cảnh báo ô nhiễm theo ngưỡng', body: (x, y, w) => {
  let s = kpis(x, y, w, ['Tiến độ học\n62%', 'Điểm mới\n8.5', 'Bài tập sắp hạn\n2'], 100);
  s += b(x, y + 116, w, 56, 'Cảnh báo ô nhiễm: AQI 128 vượt ngưỡng an toàn — Trạm Cầu Giấy', { fill: '#fffbeb', stroke: '#fbbf24', fs: 13 });
  s += t(x, y + 204, 'Bài tập sắp hạn', { fs: 16, weight: '700', fill: ink });
  s += table(x, y + 218, w, [
    { label: 'Bài tập', w: 0.5 }, { label: 'Hạn nộp', w: 0.2 }, { label: 'Trạng thái', w: 0.3 },
  ], [
    ['Phân tích AQI 3 ngày', '05/12', 'Chưa làm'],
    ['Đề xuất giải pháp tái chế', '08/12', 'Đang làm'],
    ['Đánh giá tác động nhà máy', '12/12', 'Đã chấm 8/10'],
  ]);
  return s;
} }) });

// 05 – Lesson view
screens.push({ file: '05-student-lesson-view.svg', build: () => page({ role: 'student', title: '05 · Học bài giảng (Lesson View)', note: 'mục lục + nội dung + quiz nhanh', body: (x, y, w) => {
  let s = b(x, y, 220, 620, 'Mục lục\n\n1. Ngưỡng AQI\n2. PM2.5 & COD\n3. Ví dụ chuỗi số liệu\n4. Bài tập nhanh\n\n(đánh dấu đã đọc ✓)', { align: 'left', fs: 13 });
  s += b(x + 236, y, w - 236, 470, 'Nội dung bài giảng\n(đoạn văn + bảng ngưỡng AQI + ví dụ chuỗi số liệu)', { fs: 14 });
  s += b(x + 236, y + 486, w - 236, 134, 'Quiz nhanh: AQI 180 thuộc mức nào?\nA. Tốt    B. Kém    C. Xấu   (chọn đáp án)', { fs: 13 });
  s += b(x + 236, y + 636, 220, 40, '✓ Đánh dấu hoàn thành', { fs: 12 });
  return s;
} }) });

// 06 – Sensor dashboard
screens.push({ file: '06-student-sensor-dashboard.svg', build: () => page({ role: 'student', title: '06 · Dashboard cảm biến (điểm nhấn)', note: 'biểu đồ Canvas + cờ cảnh báo ngưỡng', body: (x, y, w) => {
  let s = '';
  s += b(x, y, 170, 34, 'Trạm: Cầu Giấy ▾', { fs: 12 });
  s += b(x + 182, y, 120, 34, 'Từ: 27/11', { fs: 12 });
  s += b(x + 314, y, 120, 34, 'Đến: 27/11', { fs: 12 });
  s += b(x + w - 160, y, 160, 34, '＋ Thêm số liệu', { fs: 12 });
  s += kpis(x, y + 48, w, ['AQI\n128 · Kém', 'PM2.5\n35 µg/m³', 'COD\n28 mg/L', 'Cảnh báo ▲\n1 trạm'], 96);
  const chartW = w - 336;
  s += chart(x, y + 164, chartW, 300);
  s += b(x + chartW + 16, y + 164, 320, 300, 'Form thêm số liệu\n\nAQI   [______]\nPM2.5 [______]\nCOD   [______]\n\nKiểm tra: 0–500, số ≥ 0\n\n[ Lưu số liệu ]', { fs: 13 });
  s += table(x, y + 480, w, [
    { label: 'Thời gian', w: 0.24 }, { label: 'AQI', w: 0.19 }, { label: 'PM2.5', w: 0.19 }, { label: 'COD', w: 0.19 }, { label: 'Phân hạng', w: 0.19 },
  ], [
    ['08:00 27/11', '128', '35', '28', 'Kém'],
    ['09:00 27/11', '140', '41', '30', 'Kém'],
    ['10:00 27/11', '96', '22', '25', 'Trung bình'],
    ['11:00 27/11', '72', '18', '21', 'Trung bình'],
  ]);
  return s;
} }) });

// 07 – Exercise do
screens.push({ file: '07-student-exercise-do.svg', build: () => page({ role: 'student', title: '07 · Làm bài tập (Exercise Do)', note: 'stepper 3 bước · lưu nháp · nộp bài', body: (x, y, w) => {
  let s = b(x, y, w, 86, 'Đề bài: Phân tích chuỗi số liệu AQI 3 ngày tại Trạm Cầu Giấy và đề xuất giải pháp giảm thiểu', { align: 'left', fs: 13 });
  const stepY = y + 130;
  const labels = ['Bước 1: Nhận số liệu', 'Bước 2: Đánh giá', 'Bước 3: Đề xuất giải pháp'];
  labels.forEach((lb, i) => {
    const cxx = x + 60 + i * 300;
    s += '<circle cx="' + cxx + '" cy="' + stepY + '" r="18" fill="#ffffff" stroke="' + line + '"/>';
    s += t(cxx, stepY + 5, String(i + 1), { fs: 13, anchor: 'middle', weight: '700' });
    s += t(cxx + 28, stepY + 5, lb, { fs: 13, fill: ink });
    if (i < 2) s += l(cxx + 140, stepY, cxx + 238, stepY, { dash: true });
  });
  s += b(x, y + 176, w, 210, 'Nội dung bước hiện tại: sinh viên nhập câu trả lời\n(gợi ý từng bước · không cho nộp khi còn bước trống)', { align: 'left', fs: 13 });
  const btns = ['← Quay lại', 'Tiếp →', 'Lưu nháp', 'Nộp bài'];
  let bx2 = x;
  btns.forEach((lb) => { const ww = lb.length * 9 + 28; s += b(bx2, y + 402, ww, 40, lb, { fs: 12 }); bx2 += ww + 12; });
  s += b(x, y + 462, w, 190, 'Kết quả (hiện sau khi giảng viên chấm)\nĐiểm: 8/10 · Nhận xét: ...\nLời giải từng bước: 1 → 2 → 3', { align: 'left', fs: 13 });
  return s;
} }) });

// 08 – Recycle sim
screens.push({ file: '08-student-recycle-sim.svg', build: () => page({ role: 'student', title: '08 · Mô phỏng tái chế (điểm nhấn)', note: 'kéo thả + bấm chọn · chấm điểm · giải thích', body: (x, y, w) => {
  let s = b(x, y, w, 44, 'Tiến trình: Bước 4/10 · Điểm: 30        (thanh tiến trình)', { fs: 13 });
  const g = 20;
  const bw = (w - 2 * g) / 3;
  ['Thùng HỮU CƠ\n(kéo thả rác vào đây)', 'Thùng TÁI CHẾ\n(kéo thả rác vào đây)', 'Thùng NGUY HẠI\n(kéo thả rác vào đây)'].forEach((lb, i) => { s += b(x + i * (bw + g), y + 60, bw, 300, lb, { dash: true, fs: 14 }); });
  s += t(x, y + 392, 'Khay rác (kéo vào thùng hoặc bấm chọn)', { fs: 14, weight: '700', fill: ink });
  const items = ['Vỏ chuối', 'Chai nhựa', 'Pin', 'Giấy báo', 'Bóng đèn', 'Túi nilon', 'Hộp sữa', 'Rau thừa'];
  const iw = (w - 3 * 12) / 4;
  items.forEach((it, i) => {
    const col = i % 4;
    const row = Math.floor(i / 4);
    s += b(x + col * (iw + 12), y + 408 + row * 52, iw, 42, it, { fs: 12 });
  });
  s += b(x, y + 512, w, 84, 'Phản hồi: "Chính xác! Vỏ chuối là rác hữu cơ — ủ compost được."\nSai: giải thích quy tắc + chỉ ra thùng đúng', { align: 'left', fs: 13 });
  s += t(x, y + 626, 'Tổng kết cuối lượt + nút chơi lại (lưu kết quả LocalStorage)', { fs: 12, fill: muted });
  return s;
} }) });

// 09 – Teacher dashboard
screens.push({ file: '09-teacher-dashboard.svg', build: () => page({ role: 'teacher', title: '09 · Dashboard giảng viên', note: 'tổng quan lớp · bài chờ chấm · trạm cảnh báo', body: (x, y, w) => {
  let s = kpis(x, y, w, ['Lớp học\n62 sinh viên', 'Bài chờ chấm\n8', 'Trạm cảnh báo\n1', 'Bài tập mở\n3'], 96);
  const leftW = Math.round(w * 0.6);
  const rightW = w - leftW - 16;
  s += t(x, y + 126, 'Bài nộp chờ chấm', { fs: 15, weight: '700', fill: ink });
  s += table(x, y + 140, leftW, [
    { label: 'Sinh viên', w: 0.4 }, { label: 'Bài tập', w: 0.4 }, { label: 'Nộp lúc', w: 0.2 },
  ], [
    ['Nguyễn Văn A', 'Phân tích AQI', '08:12'],
    ['Trần Thị B', 'Đề xuất giải pháp', '09:45'],
    ['Lê Văn C', 'Phân tích AQI', '10:20'],
    ['Phạm Thị D', 'Đánh giá tác động', '11:05'],
  ]);
  s += t(x + leftW + 16, y + 126, 'Trạm cảnh báo', { fs: 15, weight: '700', fill: ink });
  s += b(x + leftW + 16, y + 140, rightW, 220, 'Trạm Cầu Giấy\nAQI 128 · vượt ngưỡng\n\nTrạm Hà Đông\nAQI 96 · bình thường', { align: 'left', fs: 13 });
  return s;
} }) });

// 10 – Lesson manage
screens.push({ file: '10-teacher-lesson-manage.svg', build: () => page({ role: 'teacher', title: '10 · Quản lý bài giảng (Lesson Manage)', note: 'CRUD · trạng thái Nháp / Xuất bản / Lưu trữ', body: (x, y, w) => {
  let s = b(x, y, 320, 34, 'Tìm theo tiêu đề...', { align: 'left', fs: 12 });
  s += b(x + 332, y, 190, 34, 'Trạng thái: Tất cả ▾', { fs: 12 });
  s += b(x + w - 180, y, 180, 34, '＋ Tạo bài giảng', { fs: 12 });
  s += table(x, y + 56, w, [
    { label: 'Tiêu đề', w: 0.32 }, { label: 'Chủ đề', w: 0.2 }, { label: 'Trạng thái', w: 0.16 }, { label: 'Cập nhật', w: 0.16 }, { label: 'Thao tác', w: 0.16 },
  ], [
    ['Chỉ số AQI và phân hạng', 'Ô nhiễm', 'Đã xuất bản', '27/11', 'Sửa · Lưu trữ'],
    ['PM2.5: nguồn và tác động', 'Ô nhiễm', 'Nháp', '26/11', 'Sửa · Xóa nháp'],
    ['Chu trình tái chế nhựa', 'Tái chế', 'Đã xuất bản', '25/11', 'Sửa · Lưu trữ'],
    ['Hệ sinh thái rừng ngập mặn', 'Sinh thái', 'Lưu trữ', '20/11', 'Khôi phục'],
    ['Biến đổi khí hậu cơ bản', 'Khí hậu', 'Nháp', '19/11', 'Sửa'],
  ]);
  s += t(x, y + 350, 'Modal thêm/sửa: Tiêu đề, Chủ đề, Tóm tắt, Nội dung, Trạng thái + nút Lưu / Hủy', { fs: 12, fill: muted });
  s += b(x, y + 366, 620, 240, 'Modal: Tạo bài giảng\n\n[Tiêu đề ______]\n[Chủ đề ▾]\n[Nội dung ______]\n\n[Lưu]   [Hủy]', { align: 'left', fs: 13 });
  return s;
} }) });

// 11 – Station manage
screens.push({ file: '11-teacher-station-manage.svg', build: () => page({ role: 'teacher', title: '11 · Quản lý trạm cảm biến (Station Manage)', note: 'CRUD trạm + xem readings', body: (x, y, w) => {
  let s = b(x, y, 320, 34, 'Tìm trạm...', { align: 'left', fs: 12 });
  s += b(x + w - 160, y, 160, 34, '＋ Thêm trạm', { fs: 12 });
  s += table(x, y + 56, w, [
    { label: 'Tên trạm', w: 0.24 }, { label: 'Vị trí', w: 0.2 }, { label: 'Thông số', w: 0.26 }, { label: 'Trạng thái', w: 0.14 }, { label: 'Thao tác', w: 0.16 },
  ], [
    ['Trạm Cầu Giấy', 'Hà Nội', 'AQI · PM2.5 · COD', 'Hoạt động', 'Sửa · Lưu trữ'],
    ['Trạm Hà Đông', 'Hà Nội', 'AQI · PM2.5', 'Hoạt động', 'Sửa · Lưu trữ'],
    ['Trạm Long Biên', 'Hà Nội', 'AQI · COD', 'Hoạt động', 'Sửa · Lưu trữ'],
    ['Trạm cũ 2024', 'Hà Nội', 'AQI', 'Lưu trữ', 'Khôi phục'],
  ]);
  const fw = Math.round(w * 0.46);
  s += b(x, y + 290, fw, 260, 'Cấu hình trạm\n\nTên trạm [____]\nVị trí [____]\nThông số: ☑ AQI  ☑ PM2.5  ☑ COD\nTrạng thái: Hoạt động / Lưu trữ\n\n[Lưu]', { align: 'left', fs: 13 });
  s += b(x + fw + 16, y + 290, w - fw - 16, 260, 'Số liệu gần nhất của trạm\n(bảng readings: thời gian · AQI · PM2.5 · COD)', { align: 'left', fs: 13 });
  return s;
} }) });

// 12 – Exercise build
screens.push({ file: '12-teacher-exercise-build.svg', build: () => page({ role: 'teacher', title: '12 · Tạo bài tập (Exercise Build)', note: 'form động + preview lời giải từng bước', body: (x, y, w) => {
  const fw = Math.round(w * 0.62);
  const pw = w - fw - 16;
  let s = b(x, y, fw, 560, 'Form tạo bài tập\n\nTiêu đề [____________]\n\nTình huống (textarea) ______________\n\nCác bước gợi ý:\n  Bước 1 [______]   [+ Thêm bước]\n  Bước 2 [______]\n\nRubric (thang điểm) ______________\n\nLời giải từng bước ______________\n\n[Lưu nháp]    [Xuất bản]', { align: 'left', fs: 13 });
  s += b(x + fw + 16, y, pw, 420, 'Preview đề bài\n(xem như sinh viên)\n\nĐề bài...\nCác bước...\nHạn nộp...', { align: 'left', fs: 13 });
  return s;
} }) });

// 13 – Grading
screens.push({ file: '13-teacher-grading.svg', build: () => page({ role: 'teacher', title: '13 · Chấm bài (Grading)', note: 'danh sách + panel chi tiết + trả điểm', body: (x, y, w) => {
  let s = b(x, y, 360, 520, 'Danh sách bài nộp\n\n• Nguyễn Văn A — Chờ chấm\n• Trần Thị B — Chờ chấm\n• Lê Văn C — Chờ chấm\n• Phạm Thị D — Đã chấm', { align: 'left', fs: 13 });
  const rw = w - 376;
  s += b(x + 376, y, rw, 300, 'Bài làm của sinh viên\nBước 1: ...\nBước 2: ...\nBước 3: ...', { align: 'left', fs: 13 });
  s += b(x + 376, y + 316, rw, 204, 'Chấm điểm\nĐiểm (0–10): [____]   ← kiểm tra hợp lệ\nNhận xét: [________________]\n\n[Trả điểm]    [Lưu nháp]', { align: 'left', fs: 13 });
  return s;
} }) });

// 14 – Admin dashboard
screens.push({ file: '14-admin-dashboard.svg', build: () => page({ role: 'admin', title: '14 · Dashboard quản trị', note: 'thống kê toàn hệ thống', body: (x, y, w) => {
  let s = kpis(x, y, w, ['Tài khoản\n120', 'Bài nộp\n45', 'Tips chờ duyệt\n6', 'Trạm hoạt động\n5'], 96);
  const cw1 = Math.round(w * 0.56);
  const cw2 = w - cw1 - 16;
  s += b(x, y + 126, cw1, 300, '');
  s += t(x + 16, y + 152, 'Biểu đồ: bài nộp theo tuần (cột)', { fs: 13, fill: muted });
  const bx0 = x + 30;
  const by0 = y + 126 + 260;
  const bw2 = (cw1 - 60) / 9;
  for (let i = 0; i < 8; i++) {
    const hh = 30 + i * 22;
    s += '<rect x="' + (bx0 + i * bw2) + '" y="' + (by0 - hh) + '" width="' + (bw2 * 0.7) + '" height="' + hh + '" fill="#d1d5db" stroke="#9ca3af"/>';
  }
  s += t(x + cw1 + 16, y + 126, 'Việc cần xử lý', { fs: 15, weight: '700', fill: ink });
  s += b(x + cw1 + 16, y + 140, cw2, 240, '• 6 tips chờ duyệt\n• 3 tài khoản mới\n• 1 trạm AQI cao\n\n(link nhanh tới màn tương ứng)', { align: 'left', fs: 13 });
  s += table(x, y + 456, w, [
    { label: 'Hoạt động', w: 0.5 }, { label: 'Người thực hiện', w: 0.3 }, { label: 'Thời gian', w: 0.2 },
  ], [
    ['Duyệt hướng dẫn tái chế Pin', 'admin', '09:20'],
    ['Nộp bài Phân tích AQI', 'SV Nguyễn Văn A', '08:12'],
    ['Tạo tài khoản mới', 'admin', '07:55'],
  ]);
  return s;
} }) });

// 15 – User management
screens.push({ file: '15-admin-user-management.svg', build: () => page({ role: 'admin', title: '15 · Quản lý người dùng (User Management)', note: 'CRUD · khóa/mở thay vì xóa', body: (x, y, w) => {
  let s = b(x, y, 300, 34, 'Tìm theo tên/email...', { align: 'left', fs: 12 });
  s += b(x + 312, y, 170, 34, 'Vai trò: Tất cả ▾', { fs: 12 });
  s += b(x + 494, y, 180, 34, 'Trạng thái: Tất cả ▾', { fs: 12 });
  s += b(x + w - 190, y, 190, 34, '＋ Tạo tài khoản', { fs: 12 });
  s += table(x, y + 56, w, [
    { label: 'Họ tên', w: 0.24 }, { label: 'Email', w: 0.3 }, { label: 'Vai trò', w: 0.16 }, { label: 'Trạng thái', w: 0.15 }, { label: 'Thao tác', w: 0.15 },
  ], [
    ['Nguyễn Văn A', 'a@e.tlu.edu.vn', 'Sinh viên', 'Hoạt động', 'Khóa'],
    ['Trần Thị B', 'b@e.tlu.edu.vn', 'Sinh viên', 'Hoạt động', 'Khóa'],
    ['Lê Văn C', 'c@e.tlu.edu.vn', 'Giảng viên', 'Hoạt động', 'Khóa'],
    ['Phạm Thị D', 'd@e.tlu.edu.vn', 'Sinh viên', 'Vô hiệu hóa', 'Mở khóa'],
    ['Hoàng Văn E', 'e@tlu.edu.vn', 'Quản trị', 'Hoạt động', 'Khóa'],
    ['Đỗ Thị F', 'f@e.tlu.edu.vn', 'Sinh viên', 'Hoạt động', 'Khóa'],
  ]);
  return s;
} }) });

// 16 – Recycle management
screens.push({ file: '16-admin-recycle-management.svg', build: () => page({ role: 'admin', title: '16 · Duyệt hướng dẫn tái chế (Recycle Management)', note: 'duyệt/từ chối kèm lý do', body: (x, y, w) => {
  let s = b(x, y, 220, 34, 'Đang chờ (6)', { fs: 12 });
  s += b(x + 232, y, 180, 34, 'Đã duyệt', { fs: 12 });
  s += b(x + 424, y, 190, 34, 'Bị từ chối', { fs: 12 });
  s += table(x, y + 56, w, [
    { label: 'Loại chất thải', w: 0.18 }, { label: 'Quy trình', w: 0.36 }, { label: 'Khả thi', w: 0.12 }, { label: 'Trạng thái', w: 0.14 }, { label: 'Thao tác', w: 0.2 },
  ], [
    ['Pin & ắc quy', 'Thu gom riêng → Xử lý chuyên dụng', 'Thấp', 'Đang chờ', 'Duyệt · Từ chối'],
    ['Nhựa PET', 'Làm sạch → Nghiền → Tái chế hạt', 'Cao', 'Đã duyệt', 'Sửa · Lưu trữ'],
    ['Giấy vụn', 'Thu gom → Nghiền bột', 'Cao', 'Đang chờ', 'Duyệt · Từ chối'],
    ['Bóng đèn huỳnh quang', 'Thu gom riêng → Xử lý thủy ngân', 'Thấp', 'Bị từ chối', 'Xem lý do'],
    ['Thủy tinh', 'Rửa → Nghiền → Nấu chảy', 'Cao', 'Đã duyệt', 'Sửa · Lưu trữ'],
  ]);
  s += t(x, y + 320, 'Khi Từ chối: bắt buộc nhập lý do (validate) · lịch sử duyệt hiển thị trên thẻ', { fs: 12, fill: muted });
  return s;
} }) });

// 00 – Sitemap
function sitemap() {
  let s = t(48, 60, 'Sitemap hệ thống GreenLesson (24 màn · 4 vai trò)', { fs: 24, weight: '700', fill: ink });
  s += t(48, 86, 'BTL-30 · CSE122 · Nhóm 30', { fs: 13, fill: muted });
  const cols = [
    ['Khách (3)', ['index.html\nTrang chủ / Course Overview', 'visitor-air-quality-news.html\nBản tin ô nhiễm', 'visitor-recycle-guide.html\nCẩm nang tái chế']],
    ['Sinh viên (5)', ['student-dashboard.html', 'student-lesson-view.html', 'student-sensor-dashboard.html', 'student-exercise-do.html', 'student-recycle-sim.html']],
    ['Giảng viên (5)', ['teacher-dashboard.html', 'teacher-lesson-manage.html', 'teacher-station-manage.html', 'teacher-exercise-build.html', 'teacher-grading.html']],
    ['Quản trị viên (3)', ['admin-dashboard.html', 'admin-user-management.html', 'admin-recycle-management.html']],
  ];
  const g = 24;
  const cw = (W - 96 - 3 * g) / 4;
  cols.forEach((col, i) => {
    const x = 48 + i * (cw + g);
    s += t(x, 140, col[0], { fs: 16, weight: '700', fill: ink });
    col[1].forEach((it, j) => { s += b(x, 160 + j * 92, cw, 76, it, { fs: 12 }); });
  });
  s += t(48, 900, 'Khối dùng chung (8 màn): login · register · forgot-password · profile · settings · notifications · 403 · 404', { fs: 13, fill: muted });
  s += t(48, 924, 'Tính năng trực quan hóa: 06 biểu đồ Canvas · 08 mô phỏng tái chế · 02 tooltip ngưỡng · 07 bài tập từng bước', { fs: 13, fill: muted });
  return svgWrap(W, H, s);
}

// Mobile frames (375 x 812)
function mobile(title, note, items) {
  let s = '<rect x="0" y="0" width="375" height="56" fill="#ffffff"/>' + l(0, 56, 375, 56);
  s += b(16, 14, 28, 28, '', { fill: soft2, rx: 6 });
  s += t(54, 35, 'GreenLesson', { fs: 14, weight: '700', fill: ink });
  s += t(355, 35, '☰', { fs: 18, anchor: 'end', fill: muted });
  s += t(16, 84, title, { fs: 16, weight: '700', fill: ink });
  s += t(16, 104, note, { fs: 11, fill: muted });
  let y = 120;
  items.forEach((it) => {
    const ih = Number(it[0]);
    s += b(16, y, 343, ih, it[1], { fs: 12 });
    y += ih + 12;
  });
  return svgWrap(375, 812, s);
}

const mobiles = [
  ['mobile-01-index.svg', mobile('01 · Trang chủ', 'mobile 375px · có mô hình 3D', [['130', 'Hero: giới thiệu môn\n[Nút Đăng nhập]'], ['64', 'Lộ trình 4 chặng (cuộn ngang)'], ['210', 'Mô hình 3D tương tác\n[kịch bản] · thanh trượt\n4 điểm + · AQI ước tính'], ['40', 'Lọc: Tất cả · Tốt · TB · Kém · Xấu'], ['70', 'Bản tin ô nhiễm mới nhất'], ['50', 'Cẩm nang tái chế'], ['40', 'Footer']])],
  ['mobile-02-sensor-dashboard.svg', mobile('06 · Dashboard cảm biến', 'mobile 375px · bản mẫu', [['60', 'Trạm: Cầu Giấy ▾'], ['60', 'AQI 128 · Kém'], ['60', 'PM2.5 35 · COD 28'], ['210', 'Biểu đồ Canvas (thu nhỏ, vuốt ngang)'], ['60', '＋ Thêm số liệu'], ['80', 'Bảng readings (cuộn ngang)']])],
  ['mobile-03-grading.svg', mobile('13 · Chấm bài', 'mobile 375px · bản mẫu', [['90', 'Danh sách bài nộp (3)'], ['190', 'Bài làm chi tiết (stepper)'], ['70', 'Điểm (0–10) [____]'], ['70', 'Nhận xét [________]'], ['60', '[Trả điểm]']])],
  ['mobile-04-user-management.svg', mobile('15 · Quản lý người dùng', 'mobile 375px · bản mẫu', [['60', 'Tìm kiếm + lọc vai trò'], ['50', 'Nguyễn Văn A · SV · Hoạt động'], ['50', 'Trần Thị B · SV · Hoạt động'], ['50', 'Lê Văn C · GV · Hoạt động'], ['50', 'Phạm D · SV · Vô hiệu hóa'], ['60', '＋ Tạo tài khoản']])],
];

let count = 0;
fs.writeFileSync(path.join(OUT, '00-sitemap.svg'), sitemap(), 'utf8');
count++;
for (const sc of screens) {
  ACTIVE_ID = ACTIVE[sc.file.slice(0, 2)] == null ? 0 : ACTIVE[sc.file.slice(0, 2)];
  fs.writeFileSync(path.join(OUT, sc.file), sc.build(), 'utf8');
  count++;
}
for (const [file, svg] of mobiles) {
  fs.writeFileSync(path.join(OUT, file), svg, 'utf8');
  count++;
}
console.log('Generated ' + count + ' wireframe SVG files in ' + OUT);
=======
// Sinh bộ wireframe SVG (lo-fi) cho GreenLesson – Mốc 1.
// Chạy: node design/generate-wireframes.mjs
import fs from 'node:fs';
import path from 'node:path';

const OUT = path.join(import.meta.dirname, 'wireframes');
fs.mkdirSync(OUT, { recursive: true });

const W = 1440;
const H = 1024;
const ink = '#111827';
const muted = '#6b7280';
const line = '#9ca3af';
const soft = '#f3f4f6';
const soft2 = '#eef2f7';

let ACTIVE_ID = 0;
const ACTIVE = {
  '04': 0, '05': 1, '06': 3, '07': 2, '08': 4,
  '09': 0, '10': 1, '11': 2, '12': 3, '13': 4,
  '14': 0, '15': 1, '16': 2,
};

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function t(x, y, s, o = {}) {
  return '<text x="' + x + '" y="' + y + '" font-size="' + (o.fs || 14) + '" font-weight="' + (o.weight || '400') + '" fill="' + (o.fill || '#374151') + '" text-anchor="' + (o.anchor || 'start') + '">' + esc(s) + '</text>';
}

function l(x1, y1, x2, y2, o = {}) {
  return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + (o.stroke || line) + '" ' + (o.dash ? 'stroke-dasharray="4 4"' : '') + '/>';
}

function b(x, y, w, h, label = '', o = {}) {
  let s = '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + (o.rx == null ? 8 : o.rx) + '" fill="' + (o.fill || '#f9fafb') + '" stroke="' + (o.stroke || line) + '" ' + (o.dash ? 'stroke-dasharray="6 4"' : '') + '/>';
  if (label) {
    const lines = String(label).split('\n');
    const fs2 = o.fs || 13;
    const lh = fs2 + 6;
    const cx = o.align === 'left' ? x + 14 : x + w / 2;
    const anchor = o.align === 'left' ? 'start' : 'middle';
    const y0 = y + h / 2 - ((lines.length - 1) * lh) / 2 + fs2 * 0.36;
    lines.forEach((ln, i) => { s += t(cx, y0 + i * lh, ln, { fs: fs2, anchor: anchor, fill: o.color || '#4b5563' }); });
  }
  return s;
}

function table(x, y, w, cols, rows, rh = 34) {
  let s = '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="32" fill="' + soft + '" stroke="#e5e7eb"/>';
  let cx = x;
  cols.forEach((c) => { s += t(cx + 10, y + 21, c.label, { fs: 12, weight: '700', fill: muted }); cx += c.w * w; });
  rows.forEach((r, ri) => {
    const ry = y + 32 + ri * rh;
    s += '<rect x="' + x + '" y="' + ry + '" width="' + w + '" height="' + rh + '" fill="#ffffff" stroke="#e5e7eb"/>';
    let cxx = x;
    r.forEach((cell, ci) => { s += t(cxx + 10, ry + 22, cell, { fs: 12 }); cxx += cols[ci].w * w; });
  });
  return s;
}

function kpis(x, y, w, items, h = 100) {
  const g = 16;
  const cw = (w - g * (items.length - 1)) / items.length;
  return items.map((it, i) => b(x + i * (cw + g), y, cw, h, it, { fs: 13 })).join('');
}

function chart(x, y, w, h) {
  let s = b(x, y, w, h, '');
  const px = x + 54;
  const py = y + 20;
  const pw = w - 84;
  const ph = h - 76;
  const bands = ['0–50 Tốt', '51–100 TB', '101–150 Kém', '151–200 Xấu', '201+ Nguy hại'];
  const bh = ph / 5;
  bands.forEach((lb, i) => {
    s += '<rect x="' + px + '" y="' + (py + i * bh) + '" width="' + pw + '" height="' + bh + '" fill="' + (i % 2 ? '#f9fafb' : soft) + '" stroke="#e5e7eb"/>';
    s += t(px - 8, py + i * bh + bh / 2 + 4, lb, { fs: 10, anchor: 'end', fill: muted });
  });
  const vals = [0.62, 0.55, 0.68, 0.72, 0.4, 0.47, 0.3];
  const pts = vals.map((v, i) => (px + (i / (vals.length - 1)) * pw) + ',' + (py + (1 - v) * ph)).join(' ');
  s += '<polyline points="' + pts + '" fill="none" stroke="#374151" stroke-width="2"/>';
  s += l(px, py + ph, px + pw, py + ph) + l(px, py, px, py + ph);
  s += t(x + 14, y + h - 20, 'Biểu đồ Canvas: AQI theo giờ · dải màu phân hạng · tooltip điểm đang trỏ', { fs: 12, fill: muted });
  return s;
}

const NAV = {
  guest: ['Trang chủ', 'Bản tin', 'Cẩm nang tái chế', 'Đăng nhập'],
  student: ['Hôm nay', 'Bài giảng', 'Bài tập', 'Cảm biến', 'Tái chế', 'Điểm'],
  teacher: ['Dashboard', 'Bài giảng', 'Trạm', 'Bài tập', 'Chấm điểm'],
  admin: ['Dashboard', 'Người dùng', 'Duyệt tái chế', 'Cài đặt'],
};

const SIDEBAR = {
  student: ['Hôm nay', 'Bài giảng', 'Bài tập', 'Dashboard cảm biến', 'Cẩm nang tái chế', 'Điểm của tôi'],
  teacher: ['Dashboard', 'Quản lý bài giảng', 'Quản lý trạm', 'Tạo bài tập', 'Chấm điểm'],
  admin: ['Dashboard', 'Quản lý người dùng', 'Duyệt tái chế', 'Cài đặt'],
};

function chrome(role) {
  let s = '<rect x="0" y="0" width="' + W + '" height="72" fill="#ffffff"/>' + l(0, 72, W, 72);
  s += b(24, 20, 34, 32, '', { fill: soft2, rx: 6 });
  s += t(68, 42, 'GreenLesson', { fs: 17, weight: '700', fill: ink });
  let nx = 220;
  NAV[role].forEach((item) => {
    s += t(nx, 42, item, { fs: 13, fill: muted });
    nx += item.length * 8 + 34;
  });
  const roleLabel = { guest: 'Khách', student: 'Sinh viên', teacher: 'Giảng viên', admin: 'Quản trị' }[role];
  s += b(W - 230, 22, 112, 28, roleLabel, { fs: 12, fill: soft, rx: 14 });
  s += '<circle cx="' + (W - 70) + '" cy="36" r="16" fill="' + soft2 + '" stroke="' + line + '"/>';

  let cx = 48;
  if (role !== 'guest') {
    s += '<rect x="0" y="72" width="240" height="' + (H - 72) + '" fill="#f8fafc"/>' + l(240, 72, 240, H);
    SIDEBAR[role].forEach((it, i) => {
      const sy = 110 + i * 48;
      const on = i === ACTIVE_ID;
      s += b(16, sy, 208, 38, '', { fill: on ? soft2 : '#ffffff', stroke: '#e5e7eb' });
      s += t(32, sy + 24, it, { fs: 13, fill: on ? ink : muted, weight: on ? '600' : '400' });
    });
    cx = 280;
  }
  return { svg: s, cx: cx, cw: W - cx - 48 };
}

function svgWrap(w, h, body) {
  return '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '" font-family="Arial, Helvetica, sans-serif">\n<rect width="' + w + '" height="' + h + '" fill="#ffffff"/>\n' + body + '\n</svg>';
}

function page(opts) {
  const ch = chrome(opts.role);
  let body = t(ch.cx, 116, opts.title, { fs: 22, weight: '700', fill: ink });
  body += t(ch.cx, 140, 'Wireframe lo-fi · ' + opts.note, { fs: 12, fill: muted });
  body += opts.body(ch.cx, 164, ch.cw);
  body += t(ch.cx, H - 24, 'Trạng thái cần thể hiện: Đang tải · Rỗng · Thành công · Lỗi (và trạng thái nghiệp vụ riêng nếu có)', { fs: 12, fill: muted });
  return svgWrap(W, H, ch.svg + body);
}

const screens = [];

// 01 – Trang chủ / Course Overview
screens.push({ file: '01-index.svg', build: () => page({ role: 'guest', title: '01 · Trang chủ / Course Overview', note: 'màn Khách · mô hình 3D môi trường + lọc bản tin tương tác', body: (x, y, w) => {
  let s = b(x, y, w, 172, 'Hero: Giới thiệu môn Khoa học môi trường\nNút: Đăng nhập · Xem bản tin · Cẩm nang tái chế\n(ảnh minh họa môi trường)');
  s += t(x, y + 208, 'Lộ trình học 4 chặng', { fs: 16, weight: '700', fill: ink });
  const g = 16;
  const cw = (w - g * 3) / 4;
  ['Chặng 1\nÔ nhiễm môi trường', 'Chặng 2\nSinh thái', 'Chặng 3\nBiến đổi khí hậu', 'Chặng 4\nTái chế & giải pháp'].forEach((lb, i) => { s += b(x + i * (cw + g), y + 222, cw, 88, lb); });

  // Mô hình môi trường tương tác (SVG isometric + kịch bản + thanh trượt)
  s += t(x, y + 346, 'Mô hình môi trường tương tác (SVG isometric)', { fs: 16, weight: '700', fill: ink });
  const my = y + 360;
  const mh = 244;
  const sw = Math.round(w * 0.58);
  const cw2 = w - sw - 20;
  const cx2 = x + sw + 20;
  s += b(x, my, sw, mh, '', { fill: '#f8fafc' });
  s += t(x + 16, my + 24, 'Kéo/kê chuột để nghiêng · bấm điểm + để xem giải thích', { fs: 11, fill: muted });
  const mx = x + sw / 2;
  const mcY = my + 132;
  s += '<polygon points="' + mx + ',' + (mcY - 74) + ' ' + (mx + 160) + ',' + mcY + ' ' + mx + ',' + (mcY + 74) + ' ' + (mx - 160) + ',' + mcY + '" fill="' + soft2 + '" stroke="' + line + '" stroke-dasharray="5 4"/>';
  s += t(mx, mcY - 86, 'Nhà máy · đường · sông · trạm đo · rừng cây', { fs: 11, fill: muted, anchor: 'middle' });
  [['Nhà máy', mx - 46, mcY - 8], ['Trạm đo', mx + 34, mcY - 22], ['Dòng sông', mx, mcY + 44], ['Rừng cây', mx - 104, mcY + 26]].forEach((hp) => {
    s += '<circle cx="' + hp[1] + '" cy="' + hp[2] + '" r="13" fill="#ffffff" stroke="' + ink + '"/>';
    s += t(hp[1], hp[2] + 4, '+', { fs: 13, weight: '700', fill: ink, anchor: 'middle' });
    s += t(hp[1], hp[2] + 30, hp[0], { fs: 10, fill: muted, anchor: 'middle' });
  });
  s += t(x + 16, my + mh - 14, 'Điểm + đang chọn → tiêu đề + mô tả hiển thị ngay dưới mô hình', { fs: 11, fill: muted });

  const tabW = (cw2 - 8) / 3;
  ['Hài hòa', 'Ô nhiễm', 'Giải pháp'].forEach((lb, i) => {
    s += b(cx2 + i * (tabW + 4), my + 14, tabW, 30, lb, { fs: 12, rx: 15, fill: i === 0 ? soft2 : '#ffffff', color: ink });
  });
  [['Công suất nhà máy', 40], ['Lưu lượng xe', 50], ['Độ che phủ rừng', 45]].forEach((row, i) => {
    const ry = my + 62 + i * 40;
    s += t(cx2, ry, row[0], { fs: 12, fill: ink });
    s += t(cx2 + cw2, ry, row[1] + '%', { fs: 12, weight: '700', anchor: 'end', fill: ink });
    s += l(cx2, ry + 16, cx2 + cw2, ry + 16, { stroke: '#d1d5db' });
    s += '<circle cx="' + (cx2 + cw2 * (row[1] / 100)) + '" cy="' + (ry + 16) + '" r="6" fill="#ffffff" stroke="' + ink + '"/>';
  });
  s += l(cx2, my + 190, cx2 + cw2, my + 190, { dash: true });
  s += t(cx2, my + 210, 'AQI ước tính 63 · Trung bình', { fs: 12, weight: '700', fill: ink });
  s += t(cx2, my + 228, 'PM2.5 23 µg/m³ · COD 29 mg/L', { fs: 11, fill: muted });
  s += t(cx2, my + 242, 'Mô phỏng tham khảo, không phải số liệu quan trắc', { fs: 10, fill: muted });

  s += t(x, y + 638, 'Bản tin ô nhiễm mới nhất (từ API readings)', { fs: 16, weight: '700', fill: ink });
  let chipX = x;
  [['Tất cả', true], ['Tốt', false], ['Trung bình', false], ['Kém', false], ['Xấu', false], ['Nguy hại', false]].forEach((chip) => {
    const chipW = String(chip[0]).length * 6.4 + 24;
    s += b(chipX, y + 650, chipW, 24, chip[0], { fs: 11, rx: 12, fill: chip[1] ? soft2 : '#ffffff', color: chip[1] ? ink : muted });
    chipX += chipW + 8;
  });
  const cw3 = (w - 32) / 3;
  ['Trạm Cầu Giấy · AQI 121 · Kém', 'Trạm Hà Đông · AQI 88 · Trung bình', 'Trạm Long Biên · AQI 75 · Trung bình'].forEach((lb, i) => { s += b(x + i * (cw3 + 16), y + 680, cw3, 128, lb); });
  return s;
} }) });

// 02 – Air Quality News
screens.push({ file: '02-visitor-air-quality-news.svg', build: () => page({ role: 'guest', title: '02 · Bản tin ô nhiễm (Air Quality News)', note: 'tooltip ngưỡng là điểm nhấn trực quan', body: (x, y, w) => {
  let s = t(x, y, 'Bảng ngưỡng AQI theo quy chuẩn (tra cứu nhanh)', { fs: 15, weight: '700', fill: ink });
  const bands = [['0–50', 'Tốt'], ['51–100', 'Trung bình'], ['101–150', 'Kém'], ['151–200', 'Xấu'], ['201+', 'Nguy hại']];
  const bw = (w - 40) / 5;
  bands.forEach((pair, i) => { s += b(x + i * (bw + 10), y + 14, bw, 84, pair[0] + '\n' + pair[1], { fs: 12 }); });
  s += b(x, y + 118, 210, 34, 'Khu vực: Tất cả ▾', { fs: 12 });
  s += b(x + 222, y + 118, 180, 34, 'Thời gian: 24 giờ ▾', { fs: 12 });
  s += t(x, y + 196, 'Danh sách tin — mỗi chỉ số có ⓘ tooltip: ngưỡng an toàn · đơn vị · ý nghĩa', { fs: 14, weight: '700', fill: ink });
  for (let i = 0; i < 3; i++) {
    s += b(x, y + 212 + i * 140, w, 128, '', { align: 'left' });
    s += t(x + 16, y + 244 + i * 140, 'Tin ' + (i + 1) + ': Chỉ số AQI 128 — khu vực Cầu Giấy ⓘ', { fs: 14, weight: '600', fill: ink });
    s += t(x + 16, y + 272 + i * 140, 'Đo lúc 08:00 27/11 · Nguồn: trạm cảm biến · tooltip hiện khi hover hoặc focus bàn phím', { fs: 12, fill: muted });
  }
  return s;
} }) });

// 03 – Recycle Guide
screens.push({ file: '03-visitor-recycle-guide.svg', build: () => page({ role: 'guest', title: '03 · Cẩm nang tái chế (Recycle Guide)', note: 'màn Khách · chỉ đọc dữ liệu đã duyệt', body: (x, y, w) => {
  let s = b(x, y, w, 46, 'Tìm kiếm: nhựa, pin, giấy, thủy tinh...', { align: 'left', fs: 13 });
  const g = 16;
  const cw = (w - 2 * g) / 3;
  const tips = [
    'Nhựa\nLàm sạch → Phân loại → Tái chế hạt\nKhả thi: Cao',
    'Giấy\nThu gom → Loại tạp chất → Nghiền bột\nKhả thi: Cao',
    'Kim loại\nPhân loại → Nấu chảy → Đúc\nKhả thi: Trung bình',
    'Pin & ắc quy\nThu gom riêng → Xử lý chuyên dụng\nKhả thi: Thấp (nguy hại)',
    'Thủy tinh\nRửa → Nghiền → Nấu chảy\nKhả thi: Cao',
    'Hữu cơ\nỦ compost → Phân bón\nKhả thi: Cao',
  ];
  tips.forEach((lb, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    s += b(x + col * (cw + g), y + 62 + row * 216, cw, 200, lb, { fs: 13 });
  });
  s += t(x, y + 514, 'Bấm thẻ → mở accordion quy trình chi tiết (JS)', { fs: 12, fill: muted });
  return s;
} }) });

// 04 – Student dashboard
screens.push({ file: '04-student-dashboard.svg', build: () => page({ role: 'student', title: '04 · Dashboard sinh viên', note: 'KPI + cảnh báo ô nhiễm theo ngưỡng', body: (x, y, w) => {
  let s = kpis(x, y, w, ['Tiến độ học\n62%', 'Điểm mới\n8.5', 'Bài tập sắp hạn\n2'], 100);
  s += b(x, y + 116, w, 56, 'Cảnh báo ô nhiễm: AQI 128 vượt ngưỡng an toàn — Trạm Cầu Giấy', { fill: '#fffbeb', stroke: '#fbbf24', fs: 13 });
  s += t(x, y + 204, 'Bài tập sắp hạn', { fs: 16, weight: '700', fill: ink });
  s += table(x, y + 218, w, [
    { label: 'Bài tập', w: 0.5 }, { label: 'Hạn nộp', w: 0.2 }, { label: 'Trạng thái', w: 0.3 },
  ], [
    ['Phân tích AQI 3 ngày', '05/12', 'Chưa làm'],
    ['Đề xuất giải pháp tái chế', '08/12', 'Đang làm'],
    ['Đánh giá tác động nhà máy', '12/12', 'Đã chấm 8/10'],
  ]);
  return s;
} }) });

// 05 – Lesson view
screens.push({ file: '05-student-lesson-view.svg', build: () => page({ role: 'student', title: '05 · Học bài giảng (Lesson View)', note: 'mục lục + nội dung + quiz nhanh', body: (x, y, w) => {
  let s = b(x, y, 220, 620, 'Mục lục\n\n1. Ngưỡng AQI\n2. PM2.5 & COD\n3. Ví dụ chuỗi số liệu\n4. Bài tập nhanh\n\n(đánh dấu đã đọc ✓)', { align: 'left', fs: 13 });
  s += b(x + 236, y, w - 236, 470, 'Nội dung bài giảng\n(đoạn văn + bảng ngưỡng AQI + ví dụ chuỗi số liệu)', { fs: 14 });
  s += b(x + 236, y + 486, w - 236, 134, 'Quiz nhanh: AQI 180 thuộc mức nào?\nA. Tốt    B. Kém    C. Xấu   (chọn đáp án)', { fs: 13 });
  s += b(x + 236, y + 636, 220, 40, '✓ Đánh dấu hoàn thành', { fs: 12 });
  return s;
} }) });

// 06 – Sensor dashboard
screens.push({ file: '06-student-sensor-dashboard.svg', build: () => page({ role: 'student', title: '06 · Dashboard cảm biến (điểm nhấn)', note: 'biểu đồ Canvas + cờ cảnh báo ngưỡng', body: (x, y, w) => {
  let s = '';
  s += b(x, y, 170, 34, 'Trạm: Cầu Giấy ▾', { fs: 12 });
  s += b(x + 182, y, 120, 34, 'Từ: 27/11', { fs: 12 });
  s += b(x + 314, y, 120, 34, 'Đến: 27/11', { fs: 12 });
  s += b(x + w - 160, y, 160, 34, '＋ Thêm số liệu', { fs: 12 });
  s += kpis(x, y + 48, w, ['AQI\n128 · Kém', 'PM2.5\n35 µg/m³', 'COD\n28 mg/L', 'Cảnh báo ▲\n1 trạm'], 96);
  const chartW = w - 336;
  s += chart(x, y + 164, chartW, 300);
  s += b(x + chartW + 16, y + 164, 320, 300, 'Form thêm số liệu\n\nAQI   [______]\nPM2.5 [______]\nCOD   [______]\n\nKiểm tra: 0–500, số ≥ 0\n\n[ Lưu số liệu ]', { fs: 13 });
  s += table(x, y + 480, w, [
    { label: 'Thời gian', w: 0.24 }, { label: 'AQI', w: 0.19 }, { label: 'PM2.5', w: 0.19 }, { label: 'COD', w: 0.19 }, { label: 'Phân hạng', w: 0.19 },
  ], [
    ['08:00 27/11', '128', '35', '28', 'Kém'],
    ['09:00 27/11', '140', '41', '30', 'Kém'],
    ['10:00 27/11', '96', '22', '25', 'Trung bình'],
    ['11:00 27/11', '72', '18', '21', 'Trung bình'],
  ]);
  return s;
} }) });

// 07 – Exercise do
screens.push({ file: '07-student-exercise-do.svg', build: () => page({ role: 'student', title: '07 · Làm bài tập (Exercise Do)', note: 'stepper 3 bước · lưu nháp · nộp bài', body: (x, y, w) => {
  let s = b(x, y, w, 86, 'Đề bài: Phân tích chuỗi số liệu AQI 3 ngày tại Trạm Cầu Giấy và đề xuất giải pháp giảm thiểu', { align: 'left', fs: 13 });
  const stepY = y + 130;
  const labels = ['Bước 1: Nhận số liệu', 'Bước 2: Đánh giá', 'Bước 3: Đề xuất giải pháp'];
  labels.forEach((lb, i) => {
    const cxx = x + 60 + i * 300;
    s += '<circle cx="' + cxx + '" cy="' + stepY + '" r="18" fill="#ffffff" stroke="' + line + '"/>';
    s += t(cxx, stepY + 5, String(i + 1), { fs: 13, anchor: 'middle', weight: '700' });
    s += t(cxx + 28, stepY + 5, lb, { fs: 13, fill: ink });
    if (i < 2) s += l(cxx + 140, stepY, cxx + 238, stepY, { dash: true });
  });
  s += b(x, y + 176, w, 210, 'Nội dung bước hiện tại: sinh viên nhập câu trả lời\n(gợi ý từng bước · không cho nộp khi còn bước trống)', { align: 'left', fs: 13 });
  const btns = ['← Quay lại', 'Tiếp →', 'Lưu nháp', 'Nộp bài'];
  let bx2 = x;
  btns.forEach((lb) => { const ww = lb.length * 9 + 28; s += b(bx2, y + 402, ww, 40, lb, { fs: 12 }); bx2 += ww + 12; });
  s += b(x, y + 462, w, 190, 'Kết quả (hiện sau khi giảng viên chấm)\nĐiểm: 8/10 · Nhận xét: ...\nLời giải từng bước: 1 → 2 → 3', { align: 'left', fs: 13 });
  return s;
} }) });

// 08 – Recycle sim
screens.push({ file: '08-student-recycle-sim.svg', build: () => page({ role: 'student', title: '08 · Mô phỏng tái chế (điểm nhấn)', note: 'kéo thả + bấm chọn · chấm điểm · giải thích', body: (x, y, w) => {
  let s = b(x, y, w, 44, 'Tiến trình: Bước 4/10 · Điểm: 30        (thanh tiến trình)', { fs: 13 });
  const g = 20;
  const bw = (w - 2 * g) / 3;
  ['Thùng HỮU CƠ\n(kéo thả rác vào đây)', 'Thùng TÁI CHẾ\n(kéo thả rác vào đây)', 'Thùng NGUY HẠI\n(kéo thả rác vào đây)'].forEach((lb, i) => { s += b(x + i * (bw + g), y + 60, bw, 300, lb, { dash: true, fs: 14 }); });
  s += t(x, y + 392, 'Khay rác (kéo vào thùng hoặc bấm chọn)', { fs: 14, weight: '700', fill: ink });
  const items = ['Vỏ chuối', 'Chai nhựa', 'Pin', 'Giấy báo', 'Bóng đèn', 'Túi nilon', 'Hộp sữa', 'Rau thừa'];
  const iw = (w - 3 * 12) / 4;
  items.forEach((it, i) => {
    const col = i % 4;
    const row = Math.floor(i / 4);
    s += b(x + col * (iw + 12), y + 408 + row * 52, iw, 42, it, { fs: 12 });
  });
  s += b(x, y + 512, w, 84, 'Phản hồi: "Chính xác! Vỏ chuối là rác hữu cơ — ủ compost được."\nSai: giải thích quy tắc + chỉ ra thùng đúng', { align: 'left', fs: 13 });
  s += t(x, y + 626, 'Tổng kết cuối lượt + nút chơi lại (lưu kết quả LocalStorage)', { fs: 12, fill: muted });
  return s;
} }) });

// 09 – Teacher dashboard
screens.push({ file: '09-teacher-dashboard.svg', build: () => page({ role: 'teacher', title: '09 · Dashboard giảng viên', note: 'tổng quan lớp · bài chờ chấm · trạm cảnh báo', body: (x, y, w) => {
  let s = kpis(x, y, w, ['Lớp học\n62 sinh viên', 'Bài chờ chấm\n8', 'Trạm cảnh báo\n1', 'Bài tập mở\n3'], 96);
  const leftW = Math.round(w * 0.6);
  const rightW = w - leftW - 16;
  s += t(x, y + 126, 'Bài nộp chờ chấm', { fs: 15, weight: '700', fill: ink });
  s += table(x, y + 140, leftW, [
    { label: 'Sinh viên', w: 0.4 }, { label: 'Bài tập', w: 0.4 }, { label: 'Nộp lúc', w: 0.2 },
  ], [
    ['Nguyễn Văn A', 'Phân tích AQI', '08:12'],
    ['Trần Thị B', 'Đề xuất giải pháp', '09:45'],
    ['Lê Văn C', 'Phân tích AQI', '10:20'],
    ['Phạm Thị D', 'Đánh giá tác động', '11:05'],
  ]);
  s += t(x + leftW + 16, y + 126, 'Trạm cảnh báo', { fs: 15, weight: '700', fill: ink });
  s += b(x + leftW + 16, y + 140, rightW, 220, 'Trạm Cầu Giấy\nAQI 128 · vượt ngưỡng\n\nTrạm Hà Đông\nAQI 96 · bình thường', { align: 'left', fs: 13 });
  return s;
} }) });

// 10 – Lesson manage
screens.push({ file: '10-teacher-lesson-manage.svg', build: () => page({ role: 'teacher', title: '10 · Quản lý bài giảng (Lesson Manage)', note: 'CRUD · trạng thái Nháp / Xuất bản / Lưu trữ', body: (x, y, w) => {
  let s = b(x, y, 320, 34, 'Tìm theo tiêu đề...', { align: 'left', fs: 12 });
  s += b(x + 332, y, 190, 34, 'Trạng thái: Tất cả ▾', { fs: 12 });
  s += b(x + w - 180, y, 180, 34, '＋ Tạo bài giảng', { fs: 12 });
  s += table(x, y + 56, w, [
    { label: 'Tiêu đề', w: 0.32 }, { label: 'Chủ đề', w: 0.2 }, { label: 'Trạng thái', w: 0.16 }, { label: 'Cập nhật', w: 0.16 }, { label: 'Thao tác', w: 0.16 },
  ], [
    ['Chỉ số AQI và phân hạng', 'Ô nhiễm', 'Đã xuất bản', '27/11', 'Sửa · Lưu trữ'],
    ['PM2.5: nguồn và tác động', 'Ô nhiễm', 'Nháp', '26/11', 'Sửa · Xóa nháp'],
    ['Chu trình tái chế nhựa', 'Tái chế', 'Đã xuất bản', '25/11', 'Sửa · Lưu trữ'],
    ['Hệ sinh thái rừng ngập mặn', 'Sinh thái', 'Lưu trữ', '20/11', 'Khôi phục'],
    ['Biến đổi khí hậu cơ bản', 'Khí hậu', 'Nháp', '19/11', 'Sửa'],
  ]);
  s += t(x, y + 350, 'Modal thêm/sửa: Tiêu đề, Chủ đề, Tóm tắt, Nội dung, Trạng thái + nút Lưu / Hủy', { fs: 12, fill: muted });
  s += b(x, y + 366, 620, 240, 'Modal: Tạo bài giảng\n\n[Tiêu đề ______]\n[Chủ đề ▾]\n[Nội dung ______]\n\n[Lưu]   [Hủy]', { align: 'left', fs: 13 });
  return s;
} }) });

// 11 – Station manage
screens.push({ file: '11-teacher-station-manage.svg', build: () => page({ role: 'teacher', title: '11 · Quản lý trạm cảm biến (Station Manage)', note: 'CRUD trạm + xem readings', body: (x, y, w) => {
  let s = b(x, y, 320, 34, 'Tìm trạm...', { align: 'left', fs: 12 });
  s += b(x + w - 160, y, 160, 34, '＋ Thêm trạm', { fs: 12 });
  s += table(x, y + 56, w, [
    { label: 'Tên trạm', w: 0.24 }, { label: 'Vị trí', w: 0.2 }, { label: 'Thông số', w: 0.26 }, { label: 'Trạng thái', w: 0.14 }, { label: 'Thao tác', w: 0.16 },
  ], [
    ['Trạm Cầu Giấy', 'Hà Nội', 'AQI · PM2.5 · COD', 'Hoạt động', 'Sửa · Lưu trữ'],
    ['Trạm Hà Đông', 'Hà Nội', 'AQI · PM2.5', 'Hoạt động', 'Sửa · Lưu trữ'],
    ['Trạm Long Biên', 'Hà Nội', 'AQI · COD', 'Hoạt động', 'Sửa · Lưu trữ'],
    ['Trạm cũ 2024', 'Hà Nội', 'AQI', 'Lưu trữ', 'Khôi phục'],
  ]);
  const fw = Math.round(w * 0.46);
  s += b(x, y + 290, fw, 260, 'Cấu hình trạm\n\nTên trạm [____]\nVị trí [____]\nThông số: ☑ AQI  ☑ PM2.5  ☑ COD\nTrạng thái: Hoạt động / Lưu trữ\n\n[Lưu]', { align: 'left', fs: 13 });
  s += b(x + fw + 16, y + 290, w - fw - 16, 260, 'Số liệu gần nhất của trạm\n(bảng readings: thời gian · AQI · PM2.5 · COD)', { align: 'left', fs: 13 });
  return s;
} }) });

// 12 – Exercise build
screens.push({ file: '12-teacher-exercise-build.svg', build: () => page({ role: 'teacher', title: '12 · Tạo bài tập (Exercise Build)', note: 'form động + preview lời giải từng bước', body: (x, y, w) => {
  const fw = Math.round(w * 0.62);
  const pw = w - fw - 16;
  let s = b(x, y, fw, 560, 'Form tạo bài tập\n\nTiêu đề [____________]\n\nTình huống (textarea) ______________\n\nCác bước gợi ý:\n  Bước 1 [______]   [+ Thêm bước]\n  Bước 2 [______]\n\nRubric (thang điểm) ______________\n\nLời giải từng bước ______________\n\n[Lưu nháp]    [Xuất bản]', { align: 'left', fs: 13 });
  s += b(x + fw + 16, y, pw, 420, 'Preview đề bài\n(xem như sinh viên)\n\nĐề bài...\nCác bước...\nHạn nộp...', { align: 'left', fs: 13 });
  return s;
} }) });

// 13 – Grading
screens.push({ file: '13-teacher-grading.svg', build: () => page({ role: 'teacher', title: '13 · Chấm bài (Grading)', note: 'danh sách + panel chi tiết + trả điểm', body: (x, y, w) => {
  let s = b(x, y, 360, 520, 'Danh sách bài nộp\n\n• Nguyễn Văn A — Chờ chấm\n• Trần Thị B — Chờ chấm\n• Lê Văn C — Chờ chấm\n• Phạm Thị D — Đã chấm', { align: 'left', fs: 13 });
  const rw = w - 376;
  s += b(x + 376, y, rw, 300, 'Bài làm của sinh viên\nBước 1: ...\nBước 2: ...\nBước 3: ...', { align: 'left', fs: 13 });
  s += b(x + 376, y + 316, rw, 204, 'Chấm điểm\nĐiểm (0–10): [____]   ← kiểm tra hợp lệ\nNhận xét: [________________]\n\n[Trả điểm]    [Lưu nháp]', { align: 'left', fs: 13 });
  return s;
} }) });

// 14 – Admin dashboard
screens.push({ file: '14-admin-dashboard.svg', build: () => page({ role: 'admin', title: '14 · Dashboard quản trị', note: 'thống kê toàn hệ thống', body: (x, y, w) => {
  let s = kpis(x, y, w, ['Tài khoản\n120', 'Bài nộp\n45', 'Tips chờ duyệt\n6', 'Trạm hoạt động\n5'], 96);
  const cw1 = Math.round(w * 0.56);
  const cw2 = w - cw1 - 16;
  s += b(x, y + 126, cw1, 300, '');
  s += t(x + 16, y + 152, 'Biểu đồ: bài nộp theo tuần (cột)', { fs: 13, fill: muted });
  const bx0 = x + 30;
  const by0 = y + 126 + 260;
  const bw2 = (cw1 - 60) / 9;
  for (let i = 0; i < 8; i++) {
    const hh = 30 + i * 22;
    s += '<rect x="' + (bx0 + i * bw2) + '" y="' + (by0 - hh) + '" width="' + (bw2 * 0.7) + '" height="' + hh + '" fill="#d1d5db" stroke="#9ca3af"/>';
  }
  s += t(x + cw1 + 16, y + 126, 'Việc cần xử lý', { fs: 15, weight: '700', fill: ink });
  s += b(x + cw1 + 16, y + 140, cw2, 240, '• 6 tips chờ duyệt\n• 3 tài khoản mới\n• 1 trạm AQI cao\n\n(link nhanh tới màn tương ứng)', { align: 'left', fs: 13 });
  s += table(x, y + 456, w, [
    { label: 'Hoạt động', w: 0.5 }, { label: 'Người thực hiện', w: 0.3 }, { label: 'Thời gian', w: 0.2 },
  ], [
    ['Duyệt hướng dẫn tái chế Pin', 'admin', '09:20'],
    ['Nộp bài Phân tích AQI', 'SV Nguyễn Văn A', '08:12'],
    ['Tạo tài khoản mới', 'admin', '07:55'],
  ]);
  return s;
} }) });

// 15 – User management
screens.push({ file: '15-admin-user-management.svg', build: () => page({ role: 'admin', title: '15 · Quản lý người dùng (User Management)', note: 'CRUD · khóa/mở thay vì xóa', body: (x, y, w) => {
  let s = b(x, y, 300, 34, 'Tìm theo tên/email...', { align: 'left', fs: 12 });
  s += b(x + 312, y, 170, 34, 'Vai trò: Tất cả ▾', { fs: 12 });
  s += b(x + 494, y, 180, 34, 'Trạng thái: Tất cả ▾', { fs: 12 });
  s += b(x + w - 190, y, 190, 34, '＋ Tạo tài khoản', { fs: 12 });
  s += table(x, y + 56, w, [
    { label: 'Họ tên', w: 0.24 }, { label: 'Email', w: 0.3 }, { label: 'Vai trò', w: 0.16 }, { label: 'Trạng thái', w: 0.15 }, { label: 'Thao tác', w: 0.15 },
  ], [
    ['Nguyễn Văn A', 'a@e.tlu.edu.vn', 'Sinh viên', 'Hoạt động', 'Khóa'],
    ['Trần Thị B', 'b@e.tlu.edu.vn', 'Sinh viên', 'Hoạt động', 'Khóa'],
    ['Lê Văn C', 'c@e.tlu.edu.vn', 'Giảng viên', 'Hoạt động', 'Khóa'],
    ['Phạm Thị D', 'd@e.tlu.edu.vn', 'Sinh viên', 'Vô hiệu hóa', 'Mở khóa'],
    ['Hoàng Văn E', 'e@tlu.edu.vn', 'Quản trị', 'Hoạt động', 'Khóa'],
    ['Đỗ Thị F', 'f@e.tlu.edu.vn', 'Sinh viên', 'Hoạt động', 'Khóa'],
  ]);
  return s;
} }) });

// 16 – Recycle management
screens.push({ file: '16-admin-recycle-management.svg', build: () => page({ role: 'admin', title: '16 · Duyệt hướng dẫn tái chế (Recycle Management)', note: 'duyệt/từ chối kèm lý do', body: (x, y, w) => {
  let s = b(x, y, 220, 34, 'Đang chờ (6)', { fs: 12 });
  s += b(x + 232, y, 180, 34, 'Đã duyệt', { fs: 12 });
  s += b(x + 424, y, 190, 34, 'Bị từ chối', { fs: 12 });
  s += table(x, y + 56, w, [
    { label: 'Loại chất thải', w: 0.18 }, { label: 'Quy trình', w: 0.36 }, { label: 'Khả thi', w: 0.12 }, { label: 'Trạng thái', w: 0.14 }, { label: 'Thao tác', w: 0.2 },
  ], [
    ['Pin & ắc quy', 'Thu gom riêng → Xử lý chuyên dụng', 'Thấp', 'Đang chờ', 'Duyệt · Từ chối'],
    ['Nhựa PET', 'Làm sạch → Nghiền → Tái chế hạt', 'Cao', 'Đã duyệt', 'Sửa · Lưu trữ'],
    ['Giấy vụn', 'Thu gom → Nghiền bột', 'Cao', 'Đang chờ', 'Duyệt · Từ chối'],
    ['Bóng đèn huỳnh quang', 'Thu gom riêng → Xử lý thủy ngân', 'Thấp', 'Bị từ chối', 'Xem lý do'],
    ['Thủy tinh', 'Rửa → Nghiền → Nấu chảy', 'Cao', 'Đã duyệt', 'Sửa · Lưu trữ'],
  ]);
  s += t(x, y + 320, 'Khi Từ chối: bắt buộc nhập lý do (validate) · lịch sử duyệt hiển thị trên thẻ', { fs: 12, fill: muted });
  return s;
} }) });

// 00 – Sitemap
function sitemap() {
  let s = t(48, 60, 'Sitemap hệ thống GreenLesson (24 màn · 4 vai trò)', { fs: 24, weight: '700', fill: ink });
  s += t(48, 86, 'BTL-30 · CSE122 · Nhóm 30', { fs: 13, fill: muted });
  const cols = [
    ['Khách (3)', ['index.html\nTrang chủ / Course Overview', 'visitor-air-quality-news.html\nBản tin ô nhiễm', 'visitor-recycle-guide.html\nCẩm nang tái chế']],
    ['Sinh viên (5)', ['student-dashboard.html', 'student-lesson-view.html', 'student-sensor-dashboard.html', 'student-exercise-do.html', 'student-recycle-sim.html']],
    ['Giảng viên (5)', ['teacher-dashboard.html', 'teacher-lesson-manage.html', 'teacher-station-manage.html', 'teacher-exercise-build.html', 'teacher-grading.html']],
    ['Quản trị viên (3)', ['admin-dashboard.html', 'admin-user-management.html', 'admin-recycle-management.html']],
  ];
  const g = 24;
  const cw = (W - 96 - 3 * g) / 4;
  cols.forEach((col, i) => {
    const x = 48 + i * (cw + g);
    s += t(x, 140, col[0], { fs: 16, weight: '700', fill: ink });
    col[1].forEach((it, j) => { s += b(x, 160 + j * 92, cw, 76, it, { fs: 12 }); });
  });
  s += t(48, 900, 'Khối dùng chung (8 màn): login · register · forgot-password · profile · settings · notifications · 403 · 404', { fs: 13, fill: muted });
  s += t(48, 924, 'Tính năng trực quan hóa: 06 biểu đồ Canvas · 08 mô phỏng tái chế · 02 tooltip ngưỡng · 07 bài tập từng bước', { fs: 13, fill: muted });
  return svgWrap(W, H, s);
}

// Mobile frames (375 x 812)
function mobile(title, note, items) {
  let s = '<rect x="0" y="0" width="375" height="56" fill="#ffffff"/>' + l(0, 56, 375, 56);
  s += b(16, 14, 28, 28, '', { fill: soft2, rx: 6 });
  s += t(54, 35, 'GreenLesson', { fs: 14, weight: '700', fill: ink });
  s += t(355, 35, '☰', { fs: 18, anchor: 'end', fill: muted });
  s += t(16, 84, title, { fs: 16, weight: '700', fill: ink });
  s += t(16, 104, note, { fs: 11, fill: muted });
  let y = 120;
  items.forEach((it) => {
    const ih = Number(it[0]);
    s += b(16, y, 343, ih, it[1], { fs: 12 });
    y += ih + 12;
  });
  return svgWrap(375, 812, s);
}

const mobiles = [
  ['mobile-01-index.svg', mobile('01 · Trang chủ', 'mobile 375px · có mô hình 3D', [['130', 'Hero: giới thiệu môn\n[Nút Đăng nhập]'], ['64', 'Lộ trình 4 chặng (cuộn ngang)'], ['210', 'Mô hình 3D tương tác\n[kịch bản] · thanh trượt\n4 điểm + · AQI ước tính'], ['40', 'Lọc: Tất cả · Tốt · TB · Kém · Xấu'], ['70', 'Bản tin ô nhiễm mới nhất'], ['50', 'Cẩm nang tái chế'], ['40', 'Footer']])],
  ['mobile-02-sensor-dashboard.svg', mobile('06 · Dashboard cảm biến', 'mobile 375px · bản mẫu', [['60', 'Trạm: Cầu Giấy ▾'], ['60', 'AQI 128 · Kém'], ['60', 'PM2.5 35 · COD 28'], ['210', 'Biểu đồ Canvas (thu nhỏ, vuốt ngang)'], ['60', '＋ Thêm số liệu'], ['80', 'Bảng readings (cuộn ngang)']])],
  ['mobile-03-grading.svg', mobile('13 · Chấm bài', 'mobile 375px · bản mẫu', [['90', 'Danh sách bài nộp (3)'], ['190', 'Bài làm chi tiết (stepper)'], ['70', 'Điểm (0–10) [____]'], ['70', 'Nhận xét [________]'], ['60', '[Trả điểm]']])],
  ['mobile-04-user-management.svg', mobile('15 · Quản lý người dùng', 'mobile 375px · bản mẫu', [['60', 'Tìm kiếm + lọc vai trò'], ['50', 'Nguyễn Văn A · SV · Hoạt động'], ['50', 'Trần Thị B · SV · Hoạt động'], ['50', 'Lê Văn C · GV · Hoạt động'], ['50', 'Phạm D · SV · Vô hiệu hóa'], ['60', '＋ Tạo tài khoản']])],
];

// Khung dùng chung – Trợ lý hỏi đáp (SV3)
function assistantPanel(x, y, w, h) {
  const inner = w - 32;
  let s = b(x, y, w, h, '', { fill: '#ffffff', rx: 20, stroke: line });
  s += '<circle cx="' + (x + 34) + '" cy="' + (y + 32) + '" r="16" fill="' + soft2 + '" stroke="' + line + '"/>';
  s += t(x + 60, y + 28, 'Trợ lý GreenLesson', { fs: 15, weight: '700', fill: ink });
  s += t(x + 60, y + 47, 'Trả lời theo bộ quy tắc · dữ liệu trạm', { fs: 11, fill: muted });
  s += b(x + w - 46, y + 16, 28, 30, '×', { fs: 14, rx: 8 });
  s += l(x, y + 64, x + w, y + 64);

  const bx = x + 16;
  const bw = Math.round(inner * 0.74);
  s += b(bx, y + 84, bw, 84, '', { fill: '#f3f7f4', stroke: '#dbe7de', rx: 14 });
  s += t(bx + 14, y + 110, 'Xin chào! Mình là trợ lý GreenLesson.', { fs: 11.5 });
  s += t(bx + 14, y + 130, 'Bạn hỏi về AQI, PM2.5, COD, phân loại rác', { fs: 11.5 });
  s += t(bx + 14, y + 148, 'hoặc cách đăng ký tài khoản nhé.', { fs: 11.5 });

  const uw = Math.round(inner * 0.55);
  const uy = y + 184;
  s += b(x + w - 16 - uw, uy, uw, 42, 'AQI hôm nay thế nào?', { fs: 11.5, fill: '#e5e7eb', rx: 14 });

  const by2 = uy + 58;
  s += b(bx, by2, Math.round(inner * 0.8), 96, '', { fill: '#f3f7f4', stroke: '#dbe7de', rx: 14 });
  s += t(bx + 14, by2 + 24, 'Số liệu mới nhất từ các trạm:', { fs: 11.5 });
  s += t(bx + 14, by2 + 46, '• Cầu Giấy: AQI 128 – Kém', { fs: 11.5 });
  s += t(bx + 14, by2 + 66, '• Long Biên: AQI 96 – Trung bình', { fs: 11.5 });
  s += t(bx + 14, by2 + 86, '• Tây Hồ: AQI 74 – Trung bình', { fs: 11.5 });

  const chips = ['AQI hôm nay?', 'PM2.5 là gì?', 'Pin bỏ ở đâu?'];
  const cy2 = y + h - 190;
  let cx2 = x + 16;
  chips.forEach((label) => {
    const cw2 = Math.round(14 + label.length * 6.2);
    s += b(cx2, cy2, cw2, 30, label, { fs: 10, rx: 15 });
    cx2 += cw2 + 8;
  });
  s += l(x, cy2 - 12, x + w, cy2 - 12);

  const fy = y + h - 146;
  s += b(x + 16, fy, w - 16 - 92 - 8 - 16, 40, 'Câu hỏi của bạn…', { fs: 11, align: 'left', rx: 12 });
  s += b(x + w - 16 - 92, fy, 92, 40, 'Gửi', { fs: 12, fill: soft2, rx: 12 });

  if (w < 380) {
    s += t(x + 16, fy + 60, 'Trợ lý mô phỏng bằng JavaScript,', { fs: 9, fill: muted });
    s += t(x + 16, fy + 74, 'không gọi dịch vụ AI bên ngoài.', { fs: 9, fill: muted });
  } else {
    s += t(x + 16, fy + 64, 'Trợ lý mô phỏng bằng JavaScript, không gọi dịch vụ AI bên ngoài.', { fs: 10, fill: muted });
  }
  return s;
}

function assistantFrame() {
  const ch = chrome('guest');
  let s = ch.svg;
  s += t(ch.cx, 116, '01 · Trang chủ (khung nền) + Trợ lý hỏi đáp', { fs: 22, weight: '700', fill: ink });
  s += t(ch.cx, 140, 'Wireframe lo-fi · khung dùng chung mở từ nút nổi góc phải dưới', { fs: 12, fill: muted });
  s += b(ch.cx, 164, ch.cw, 236, 'Hero: “Học Khoa học môi trường qua dữ liệu thật”\n[mô hình 3D] · [Xem bản tin] · [Cẩm nang tái chế]', { fs: 13 });
  const half = Math.round(ch.cw * 0.48);
  s += b(ch.cx, 416, half, 150, 'Lộ trình 4 chặng', { fs: 13 });
  s += b(ch.cx + Math.round(ch.cw * 0.5), 416, Math.round(ch.cw * 0.5), 150, 'Mô hình môi trường tương tác', { fs: 13 });
  s += b(ch.cx, 582, ch.cw, 150, 'Bản tin ô nhiễm + bộ lọc AQI', { fs: 13 });
  s += b(ch.cx, 748, ch.cw, 120, 'Cẩm nang tái chế', { fs: 13 });

  s += '<rect x="0" y="72" width="' + W + '" height="' + (H - 72) + '" fill="#0f172a" opacity="0.28"/>';

  const items = [
    'Nút nổi cố định góc phải dưới, có aria-expanded',
    'Tiêu đề + dòng “Trả lời theo bộ quy tắc · dữ liệu trạm”',
    'Bong bóng trợ lý: đoạn văn + danh sách gạch đầu dòng',
    'Bong bóng người hỏi, căn phải, màu đậm hơn',
    'Chip câu hỏi gợi ý, cuộn ngang trên mobile',
    'Ô nhập + nút Gửi, kèm dòng ghi chú mô phỏng',
    'Trạng thái: “Đang soạn…”, lỗi dữ liệu, câu hỏi ngoài phạm vi',
  ];
  s += b(64, 200, 420, 84 + items.length * 34, '', { fill: '#ffffff', rx: 12 });
  s += t(84, 236, 'Khung dùng chung · Trợ lý hỏi đáp', { fs: 16, weight: '700', fill: ink });
  items.forEach((it, i) => {
    const yy = 276 + i * 34;
    s += '<circle cx="96" cy="' + (yy - 4) + '" r="10" fill="' + soft2 + '" stroke="' + line + '"/>';
    s += t(96, yy, String(i + 1), { fs: 11, weight: '700', anchor: 'middle', fill: ink });
    s += t(118, yy, it, { fs: 12 });
  });

  s += assistantPanel(980, 236, 400, 640);
  s += b(1224, 892, 156, 42, 'Hỏi trợ lý', { fill: '#ffffff', rx: 21, fs: 13 });
  s += t(972, 950, 'Khi đóng: chỉ còn nút “Hỏi trợ lý” ở góc phải dưới', { fs: 11, anchor: 'end', fill: '#ffffff' });
  return svgWrap(W, H, s);
}

function assistantMobileFrame() {
  let s = '<rect x="0" y="0" width="375" height="56" fill="#ffffff"/>' + l(0, 56, 375, 56);
  s += b(16, 14, 28, 28, '', { fill: soft2, rx: 6 });
  s += t(54, 35, 'GreenLesson', { fs: 14, weight: '700', fill: ink });
  s += t(355, 35, '☰', { fs: 18, anchor: 'end', fill: muted });
  s += t(16, 84, 'Trợ lý hỏi đáp · mobile', { fs: 16, weight: '700', fill: ink });
  s += t(16, 104, 'mobile 375px · panel rộng theo màn hình, chừa 12px hai bên', { fs: 11, fill: muted });
  s += assistantPanel(16, 120, 343, 600);
  s += b(375 - 16 - 130, 736, 130, 42, 'Hỏi trợ lý', { rx: 21, fs: 12 });
  s += t(16, 800, 'Chiều cao panel tối đa 100vh − 96px để không che mất ô nhập', { fs: 10, fill: muted });
  return svgWrap(375, 812, s);
}

let count = 0;
fs.writeFileSync(path.join(OUT, '00-sitemap.svg'), sitemap(), 'utf8');
count++;for (const sc of screens) {
  ACTIVE_ID = ACTIVE[sc.file.slice(0, 2)] == null ? 0 : ACTIVE[sc.file.slice(0, 2)];
  fs.writeFileSync(path.join(OUT, sc.file), sc.build(), 'utf8');
  count++;
}
for (const [file, svg] of mobiles) {
  fs.writeFileSync(path.join(OUT, file), svg, 'utf8');
  count++;
}
fs.writeFileSync(path.join(OUT, 'shared-01-assistant-widget.svg'), assistantFrame(), 'utf8');
count++;
fs.writeFileSync(path.join(OUT, 'mobile-05-assistant-widget.svg'), assistantMobileFrame(), 'utf8');
count++;
console.log('Generated ' + count + ' wireframe SVG files in ' + OUT);
>>>>>>> origin/main
