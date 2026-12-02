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
screens.push({ file: '01-index.svg', build: () => page({ role: 'guest', title: '01 · Trang chủ / Course Overview', note: 'màn Khách · 4 chặng học, mỗi chặng một trang riêng với 15 câu kiểm tra', body: (x, y, w) => {
  let s = b(x, y, w, 120, 'Hero: Giới thiệu môn Khoa học môi trường\nNút: Đăng nhập · Xem bản tin · Cẩm nang tái chế\n(ảnh minh họa môi trường)');

  // Lộ trình học 4 chặng: mỗi chặng một trang riêng
  s += t(x, y + 146, 'Lộ trình học 4 chặng — mỗi chặng là một trang riêng (lý thuyết tương tác + kiểm tra 15 câu)', { fs: 16, weight: '700', fill: ink });
  const cardG = 14;
  const cdW = (w - 3 * cardG) / 4;
  const cards = [
    ['1', 'Ô nhiễm môi trường', 'AQI · PM2.5 · nghịch nhiệt\n[dải AQI 5 mức]', 'Đạt 12/15', true],
    ['2', 'Nước và sinh thái', 'COD · DO · phú dưỡng\n[thanh trượt COD → DO]', 'Chưa kiểm tra', false],
    ['3', 'Biến đổi khí hậu', 'Khí nhà kính · nước biển dâng\n[sơ đồ hiệu ứng nhà kính]', 'Chưa kiểm tra', false],
    ['4', 'Tái chế và giải pháp', '3R/5R · vòng đời vật liệu\n[3 thùng rác · thời gian phân hủy]', 'Chưa kiểm tra', false],
  ];
  cards.forEach((cd, i) => {
    const cx0 = x + i * (cdW + cardG);
    s += b(cx0, y + 158, cdW, 150, '', { fill: '#fbfdff', stroke: line, rx: 12, align: 'left' });
    s += '<circle cx="' + (cx0 + 24) + '" cy="' + (y + 182) + '" r="13" fill="' + soft2 + '" stroke="' + line + '"/>';
    s += t(cx0 + 24, y + 187, cd[0], { fs: 12, weight: '700', anchor: 'middle', fill: ink });
    s += t(cx0 + 44, y + 187, cd[1], { fs: 12, weight: '700', fill: ink });
    s += b(cx0 + cdW - 84, y + 198, 74, 18, cd[3], { fs: 9, rx: 9, fill: cd[4] ? '#e5e7eb' : '#ffffff', color: muted });
    cd[2].split('\n').forEach((ln, k) => { s += t(cx0 + 14, y + 232 + k * 16, ln, { fs: 10, fill: muted }); });
    s += b(cx0 + 14, y + 268, 104, 24, 'Vào chặng ' + cd[0] + ' →', { fs: 10, rx: 8, fill: soft2, color: ink });
  });
  s += t(x, y + 328, 'Bấm thẻ → sang pages/visitor-track-*.html · Bước 1 lý thuyết, Bước 2 kiểm tra (lý thuyết ẩn khi làm bài)', { fs: 11, weight: '700', fill: ink });
  s += t(x, y + 348, 'Tiến độ từng chặng lưu LocalStorage → hiện lại trên thẻ và ở đầu trang chặng · 10/15 câu để đạt', { fs: 11, fill: muted });

  // Mô hình môi trường tương tác (SVG isometric + kịch bản + thanh trượt)
  s += t(x, y + 392, 'Mô hình môi trường tương tác (SVG isometric)', { fs: 16, weight: '700', fill: ink });
  const my = y + 406;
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

  s += t(x, y + 668, 'Bản tin ô nhiễm mới nhất (từ API readings)', { fs: 16, weight: '700', fill: ink });
  let chipX = x;
  [['Tất cả', true], ['Tốt', false], ['Trung bình', false], ['Kém', false], ['Xấu', false], ['Nguy hại', false]].forEach((chip) => {
    const chipW = String(chip[0]).length * 6.4 + 24;
    s += b(chipX, y + 678, chipW, 24, chip[0], { fs: 11, rx: 12, fill: chip[1] ? soft2 : '#ffffff', color: chip[1] ? ink : muted });
    chipX += chipW + 8;
  });
  const cw3 = (w - 32) / 3;
  ['Trạm Cầu Giấy · AQI 121 · Kém', 'Trạm Hà Đông · AQI 88 · Trung bình', 'Trạm Long Biên · AQI 75 · Trung bình'].forEach((lb, i) => { s += b(x + i * (cw3 + 16), y + 708, cw3, 100, lb); });
  return s;
} }) });

// 01a–01d – Bốn trang chặng học (mỗi chặng một trang riêng)
function trackFrame(o) {
  return page({ role: 'guest', title: o.title, note: o.note, body: (x, y, w) => {
    const inner = w - 40;
    let s = b(x, y, w, 74, 'Eyebrow: Lộ trình học · Chặng ' + o.idx + '/4    H1: ' + o.h1 + '\nChip: ' + o.chip + '    ·    Tiến độ: ' + o.summary, { align: 'left', fs: 12, fill: '#fbfdff', rx: 12 });

    s += b(x, y + 88, w, 604, '', { fill: '#ffffff', stroke: line, rx: 14 });
    const stepW = (inner - 12) / 2;
    [['Bước 1 · Lý thuyết và hình tương tác (đang hiện)', soft2], ['Bước 2 · Kiểm tra cuối chặng · 15 câu', '#ffffff']].forEach((sp, i) => {
      s += b(x + 20 + i * (stepW + 12), y + 104, stepW, 26, sp[0], { fs: 10, rx: 13, fill: sp[1], color: ink });
    });
    s += t(x + 20, y + 156, o.h3, { fs: 14, weight: '700', fill: ink });
    const lineW = [inner, Math.round(inner * 0.92), Math.round(inner * 0.78)];
    lineW.forEach((lw, i) => { s += b(x + 20, y + 170 + i * 20, lw, 10, '', { fill: '#eef2f7', stroke: 'none', rx: 5 }); });
    s += t(x + 20, y + 240, o.bullets, { fs: 11, fill: muted });

    o.widget(x + 20, y + 258, inner);

    s += b(x + 20, y + 404, 232, 30, 'Làm kiểm tra cuối chặng · 15 câu →', { fs: 10, rx: 8, fill: soft2, color: ink });
    s += t(x + 268, y + 424, o.demoNote, { fs: 10, fill: muted });

    s += l(x + 20, y + 452, x + w - 20, y + 452, { dash: true });
    s += t(x + 20, y + 474, 'Bước 2 · khối lý thuyết được ẩn hoàn toàn — kiểm tra chiếm toàn bề rộng (' + o.quizCount + ' câu, đáp án xáo trộn mỗi lần làm)', { fs: 11, weight: '700', fill: ink });
    s += b(x + 20, y + 486, o.quizCount * 11, 10, '', { fill: '#eef2f7', stroke: 'none', rx: 5 });
    for (let i = 0; i < o.quizCount; i++) {
      s += '<circle cx="' + (x + 25 + i * 11) + '" cy="' + (y + 491) + '" r="3.4" fill="' + (i < 2 ? ink : '#d1d5db') + '"/>';
    }
    s += t(x + w - 20, y + 512, 'Câu 3/' + o.quizCount, { fs: 11, weight: '700', anchor: 'end', fill: ink });
    s += t(x + 20, y + 520, o.qText, { fs: 12, fill: ink });
    const optW = (inner - 3 * 10) / 4;
    o.options.forEach((op, i) => {
      s += b(x + 20 + i * (optW + 10), y + 536, optW, 40, op, { fs: 10, rx: 8, fill: i === o.pick ? '#e5e7eb' : '#ffffff', color: ink });
    });
    s += t(x + 20, y + 596, o.explain, { fs: 11, fill: muted });
    ['[Giải thích]', '[Câu tiếp theo]', '[Xem kết quả]', '[Tạm dừng, xem lại lý thuyết]'].forEach((lb, i) => {
      const bx2 = x + 20 + i * 190;
      s += b(bx2, y + 614, 176, 26, lb, { fs: 10, rx: 8, fill: i === 1 ? soft2 : '#ffffff', color: ink });
    });
    s += t(x + 20, y + 668, 'Kết quả: Điểm chặng ' + o.idx + ': 12/15 · Mức: Vững · chỉ liệt kê ' + '3' + ' câu sai kèm đáp án đúng · [Làm lại chặng này] [Về lại lý thuyết]', { fs: 10, fill: muted });

    s += b(x, y + 712, 210, 34, '← Tất cả 4 chặng', { fs: 11 });
    s += b(x + w - 300, y + 712, 300, 34, o.next, { fs: 11, fill: soft2, color: ink });
    return s;
  } });
}

function bandWidget(x, y, w) {
  const bw = (w - 4 * 6) / 5;
  let s = t(x, y - 8, 'Dải AQI 5 mức — bấm từng mức để xem ngưỡng, tác động, khuyến cáo', { fs: 11, fill: muted });
  [['Tốt\n0–50'], ['Trung bình\n51–100'], ['Kém\n101–150'], ['Xấu\n151–200'], ['Nguy hại\n>200']].forEach((bd, i) => {
    s += b(x + i * (bw + 6), y + 4, bw, 32, bd[0], { fs: 9, rx: 8, fill: i === 2 ? soft2 : '#ffffff', color: ink });
  });
  s += b(x, y + 44, w, 46, 'Panel chi tiết mức đang chọn: Ngưỡng 101–150 · Tác động: người nhạy cảm bị ảnh hưởng · Khuyến cáo: hạn chế hoạt động ngoài trời', { align: 'left', fs: 10, fill: '#f8fafc' });
  return s;
}

function codWidget(x, y, w) {
  let s = t(x, y - 8, 'Thanh trượt COD → oxy hoà tan (DO) · cá và tảo đổi trạng thái theo giá trị', { fs: 11, fill: muted });
  s += t(x, y + 22, 'COD (mg/L)', { fs: 11, fill: ink });
  s += l(x + 110, y + 18, x + w - 120, y + 18, { stroke: '#d1d5db' });
  s += '<circle cx="' + (x + 110 + (w - 230) * 0.62) + '" cy="' + (y + 18) + '" r="7" fill="#ffffff" stroke="' + ink + '"/>';
  s += b(x + w - 100, y + 6, 100, 24, 'COD 28', { fs: 10, rx: 8 });
  s += t(x, y + 56, 'DO', { fs: 11, fill: ink });
  s += b(x + 110, y + 42, Math.round((w - 120) * 0.42), 22, '', { fill: soft2, stroke: 'none', rx: 6 });
  s += t(x + 122, y + 57, 'DO 4,4 mg/L · cá kém khoẻ · tảo tăng', { fs: 10, fill: ink });
  s += b(x, y + 74, w, 16, '', { fill: '#f8fafc', stroke: 'none' });
  return s;
}

function ghsWidget(x, y, w) {
  let s = t(x, y - 8, 'Sơ đồ hiệu ứng nhà kính + ba con số chốt (nhiệt độ, CO₂, mực nước biển)', { fs: 11, fill: muted });
  const colW = (w - 2 * 12) / 3;
  [['Bức xạ mặt trời vào', 'Khí nhà kính giữ nhiệt'], ['Bề mặt phản xạ nhiệt', 'Nhiệt tích luỹ trong khí quyển']].forEach((pair, i) => {
    s += b(x + i * (colW * 0.62 + 12), y + 4, Math.round(colW * 0.62), 56, pair[i], { fs: 10 });
  });
  s += b(x + Math.round(colW * 1.3) + 24, y + 4, Math.round(w - colW * 1.3 - 24), 56, 'CO₂ 420 ppm (thời tiền công nghiệp 280) · CH₄ GWP ≈ 28 · +1,1 °C · nước biển +3,4 mm/năm', { fs: 10 });
  s += t(x, y + 82, 'Hai nhóm giải pháp: Giảm nhẹ (cắt phát thải) và Thích ứng (chống chịu tác động) — xem thêm mô hình 3D ở trang chủ', { fs: 10, fill: muted });
  return s;
}

function binWidget(x, y, w) {
  let s = t(x, y - 8, 'Ba thùng rác + thời gian phân hủy của từng loại chất thải', { fs: 11, fill: muted });
  const colW = (w - 2 * 12) / 3;
  ['Có thể tái chế\n(chai nhựa, giấy, kim loại)', 'Chất thải hữu cơ\n(thực phẩm, vườn)', 'Còn lại / độc hại\n(pin, bóng đèn)'].forEach((lb, i) => {
    s += b(x + i * (colW + 12), y + 4, colW, 56, lb, { fs: 10 });
  });
  const decay = [['Giấy', '2–6 tháng'], ['Vỏ trái cây', '3–6 tháng'], ['Nhựa PET', '~450 năm'], ['Thuỷ tinh', '~1 triệu năm']];
  decay.forEach((d, i) => {
    const dy = y + 70 + i * 18;
    s += t(x, dy, d[0], { fs: 10, fill: ink });
    s += b(x + 110, dy - 10, Math.round((w - 200) * (0.2 + i * 0.26)), 12, '', { fill: '#eef2f7', stroke: 'none', rx: 4 });
    s += t(x + w, dy, d[1], { fs: 10, anchor: 'end', fill: muted });
  });
  return s;
}

const trackPages = [
  {
    file: 'track-01-khong-khi.svg', idx: 1, h1: 'Ô nhiễm không khí và chỉ số AQI', h3: 'Đọc chỉ số ô nhiễm không khí',
    title: '01a · Chặng 1 · Ô nhiễm không khí (trang riêng)',
    note: 'màn Khách · pages/visitor-track-air-quality.html · 15 câu kiểm tra · header theo trạng thái đăng nhập',
    chip: 'Đạt 12/15', summary: 'đã làm 1/4 chặng · Mức: Vững',
    bullets: 'Nguồn phát thải · nghịch nhiệt và lặng gió · nhóm nhạy cảm · PM2.5 ≤ 2,5 µm vào phế nang và máu',
    widget: bandWidget,
    demoNote: 'Số liệu trên dải lấy từ bản ghi mẫu assets/data/db.json (minh hoạ, không phải quan trắc thật)',
    quizCount: 15, qText: 'PM2.5 là hạt bụi có kích thước như thế nào?',
    options: ['Hạt to, dễ nhìn thấy bằng mắt', '≤ 2,5 µm — nhỏ gấp ~20 lần sợi tóc', 'Chỉ xuất hiện ở nông thôn', 'Tan hết trong nước mưa'], pick: 1,
    explain: 'Sau mỗi câu: [Giải thích] hiển thị lý do đáp án đúng · sai vẫn sang câu kế, chỉ tổng kết mới tính điểm.',
    next: 'Chặng 2 · Nước và sinh thái →',
  },
  {
    file: 'track-02-nuoc.svg', idx: 2, h1: 'Nước và sinh thái', h3: 'COD, oxy hoà tan và phú dưỡng',
    title: '01b · Chặng 2 · Nước và sinh thái (trang riêng)',
    note: 'màn Khách · pages/visitor-track-water.html · 15 câu kiểm tra · header theo trạng thái đăng nhập',
    chip: 'Chưa kiểm tra', summary: 'chưa làm bài chặng này',
    bullets: 'COD cao → vi khuẩn tiêu thụ oxy → DO giảm · cá chết · tảo nở hoa · chuỗi thức ăn và vai trò của rừng ngập mặn',
    widget: codWidget,
    demoNote: 'Hệ số quy đổi COD → DO là mô phỏng đơn giản phục vụ giảng dạy',
    quizCount: 15, qText: 'COD phản ánh điều gì trong nước?',
    options: ['Lượng oxy cần để oxy hoá chất hữu cơ', 'Nồng độ clo còn lại', 'Độ màu của nước', 'Tổng vi khuẩn coliform'], pick: 0,
    explain: 'Kéo thanh trượt COD ở Bước 1 để thấy DO và trạng thái cá/tảo đổi theo · câu hỏi lấy từ cùng nội dung.',
    next: 'Chặng 3 · Biến đổi khí hậu →',
  },
  {
    file: 'track-03-khi-hau.svg', idx: 3, h1: 'Biến đổi khí hậu xảy ra như thế nào', h3: 'Hiệu ứng nhà kính và hệ quả',
    title: '01c · Chặng 3 · Biến đổi khí hậu (trang riêng)',
    note: 'màn Khách · pages/visitor-track-climate.html · 15 câu kiểm tra · header theo trạng thái đăng nhập',
    chip: 'Chưa kiểm tra', summary: 'chưa làm bài chặng này',
    bullets: 'CO₂ / CH₄ / N₂O · băng tan làm giảm suất phản chiếu · nước biển dâng · phân bố lại mùa vụ',
    widget: ghsWidget,
    demoNote: 'Số liệu tham khảo toàn cầu (IPAA/WMO) — ghi rõ nguồn khi thuyết minh',
    quizCount: 15, qText: 'Mục tiêu giữ mức ấm lên toàn cầu theo Thoả thuận Paris là?',
    options: ['1,5 °C và cố gắng không quá 2 °C', '5 °C', 'Không giới hạn', '0 °C tuyệt đối'], pick: 0,
    explain: 'Câu hỏi phân biệt rõ giảm nhẹ (cắt phát thải) và thích ứng (chống chịu tác động).',
    next: 'Chặng 4 · Tái chế và giải pháp →',
  },
  {
    file: 'track-04-tai-che.svg', idx: 4, h1: 'Phân loại rác và vòng đời vật liệu', h3: '3R/5R và vòng đời vật liệu',
    title: '01d · Chặng 4 · Tái chế và giải pháp (trang riêng)',
    note: 'màn Khách · pages/visitor-track-recycle.html · 15 câu kiểm tra · header theo trạng thái đăng nhập',
    chip: 'Chưa kiểm tra', summary: 'chưa làm bài chặng này',
    bullets: 'Prefer thứ tự: Từ chối → Giảm → Sử dụng lại → Sửa chữa → Tái chế · nhôm tái chế tiết kiệm ~95 % năng lượng',
    widget: binWidget,
    demoNote: 'Liên kết sang cẩm nang tái chế và mô hình 3D ở trang chủ',
    quizCount: 15, qText: 'Vật liệu nào tái chế tiết kiệm năng lượng nhất so với sản xuất mới?',
    options: ['Nhôm (~95 % năng lượng)', 'Gạch vỡ', 'Bê tông', 'Pin đã qua sử dụng'], pick: 0,
    explain: 'Kết quả chặng 4 hiển thị kèm lời giải, tiến độ gộp vào thẻ chặng ở trang chủ.',
    next: 'Về mô hình môi trường ở trang chủ →',
  },
];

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
    ['Khách (3 + 4 chặng + trò chơi)', ['index.html\nTrang chủ / Course Overview', 'visitor-air-quality-news.html\nBản tin ô nhiễm', 'visitor-recycle-guide.html\nCẩm nang tái chế', 'visitor-track-air-quality.html\nChặng 1 · không khí', 'visitor-track-water.html\nChặng 2 · nước', 'visitor-track-climate.html\nChặng 3 · khí hậu', 'visitor-track-recycle.html\nChặng 4 · tái chế', 'visitor-recycle-game.html\nTrò chơi phân loại rác']],
    ['Sinh viên (5)', ['student-dashboard.html', 'student-lesson-view.html', 'student-sensor-dashboard.html', 'student-exercise-do.html', 'student-recycle-sim.html']],
    ['Giảng viên (5)', ['teacher-dashboard.html', 'teacher-lesson-manage.html', 'teacher-station-manage.html', 'teacher-exercise-build.html', 'teacher-grading.html']],
    ['Quản trị viên (3)', ['admin-dashboard.html', 'admin-user-management.html', 'admin-recycle-management.html']],
  ];
  const g = 24;
  const cw = (W - 96 - 3 * g) / 4;
  cols.forEach((col, i) => {
    const x = 48 + i * (cw + g);
    s += t(x, 140, col[0], { fs: 16, weight: '700', fill: ink });
    col[1].forEach((it, j) => { s += b(x, 160 + j * 84, cw, 70, it, { fs: 12 }); });
  });
  s += t(48, 828, 'Bốn trang chặng 01a–01d, màn trò chơi 01e và khung chatbot nằm ngoài danh mục 24 màn bắt buộc (màn bổ trợ).', { fs: 13, fill: muted });
  s += t(48, 900, 'Khối dùng chung (8 màn): login · register · forgot-password · profile · settings · notifications · 403 · 404', { fs: 13, fill: muted });
  s += t(48, 924, 'Trực quan hóa: 06 biểu đồ Canvas · 08 mô phỏng tái chế · 02 tooltip ngưỡng · 01e kéo–thả 4 thùng + bảng xếp hạng', { fs: 13, fill: muted });
  s += t(48, 948, 'Trang chủ 01: 4 thẻ chặng → mỗi chặng một trang riêng, Bước 1 lý thuyết tương tác, Bước 2 kiểm tra 15 câu (lý thuyết ẩn)', { fs: 13, fill: muted });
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
  ['mobile-01-index.svg', mobile('01 · Trang chủ', 'mobile 375px · 4 thẻ chặng, mỗi chặng mở ra một trang riêng', [['100', 'Hero: giới thiệu môn\n[Nút Đăng nhập]'], ['94', 'Lộ trình: 4 thẻ chặng xếp dọc\n[1 Ô nhiễm] [2 Nước] [3 Khí hậu] [4 Tái chế]'], ['56', 'Mỗi thẻ: chip tiến độ + [Vào chặng →]'], ['140', 'Mô hình 3D tương tác\n[kịch bản] · thanh trượt · AQI ước tính'], ['56', 'Bản tin ô nhiễm (lọc theo mức)'], ['40', 'Cẩm nang tái chế']])],
  ['mobile-06-track-page.svg', mobile('01a · Trang chặng 1', 'mobile 375px · pages/visitor-track-air-quality.html', [['56', '← Lộ trình 4 chặng · Chào, Đăng [Đăng xuất]'], ['76', 'Chặng 1/4 · Ô nhiễm không khí và chỉ số AQI\nchip: Đạt 12/15 · tiến độ'], ['56', 'Bước 1 · Lý thuyết (đang hiện)'], ['40', 'Bước 2 · Kiểm tra 15 câu'], ['150', 'Lý thuyết + dải AQI 5 mức bấm được\n(panel khuyến cáo ngay dưới)'], ['114', 'Kiểm tra cuối chặng · Câu 1/15 (lý thuyết bị ẩn)\n4 đáp án xáo trộn · [Giải thích] [Tiếp →]'], ['56', 'Điều hướng: ← chặng trước | chặng sau →']])],
  ['mobile-02-sensor-dashboard.svg', mobile('06 · Dashboard cảm biến', 'mobile 375px · bản mẫu', [['60', 'Trạm: Cầu Giấy ▾'], ['60', 'AQI 128 · Kém'], ['60', 'PM2.5 35 · COD 28'], ['210', 'Biểu đồ Canvas (thu nhỏ, vuốt ngang)'], ['60', '＋ Thêm số liệu'], ['80', 'Bảng readings (cuộn ngang)']])],
  ['mobile-03-grading.svg', mobile('13 · Chấm bài', 'mobile 375px · bản mẫu', [['90', 'Danh sách bài nộp (3)'], ['190', 'Bài làm chi tiết (stepper)'], ['70', 'Điểm (0–10) [____]'], ['70', 'Nhận xét [________]'], ['60', '[Trả điểm]']])],
  ['mobile-04-user-management.svg', mobile('15 · Quản lý người dùng', 'mobile 375px · bản mẫu', [['60', 'Tìm kiếm + lọc vai trò'], ['50', 'Nguyễn Văn A · SV · Hoạt động'], ['50', 'Trần Thị B · SV · Hoạt động'], ['50', 'Lê Văn C · GV · Hoạt động'], ['50', 'Phạm D · SV · Vô hiệu hóa'], ['60', '＋ Tạo tài khoản']])],
  ['mobile-07-recycle-game.svg', mobile('01e · Trò chơi phân loại rác', 'mobile 375px · pages/visitor-recycle-game.html · 4 thùng xếp 2×2', [['56', '← Về trang chủ · Chào, Đăng [Đăng xuất]'], ['72', 'H1: Trò chơi phân loại rác\nchip kỷ lục · 4 thùng'], ['48', 'HUD 2×2: Điểm · Thời gian · Chuỗi · Đúng/Sai\n+ thanh thời gian'], ['84', 'Khay rác 4 thẻ xếp dọc (kéo lên/xuống thùng)'], ['84', '4 thùng 2×2 · chạm thùng để thả'], ['52', 'Phản hồi: "Đúng! +14 điểm" / "Thùng đúng: …"'], ['60', '[Bắt đầu] [Tạm dừng] [Chơi lại]'], ['96', 'Khung kết quả + bảng xếp hạng (cuộn ngang)']])],
];

// Khung dùng chung – Trợ lý Xanh (chatbot SV2)
function assistantPanel(x, y, w, h) {
  const inner = w - 32;
  let s = b(x, y, w, h, '', { fill: '#ffffff', rx: 20, stroke: line });
  s += '<circle cx="' + (x + 34) + '" cy="' + (y + 32) + '" r="16" fill="' + soft2 + '" stroke="' + line + '"/>';
  s += t(x + 60, y + 28, 'Trợ lý Xanh', { fs: 15, weight: '700', fill: ink });
  s += t(x + 60, y + 47, 'Gemini hỗ trợ · có chế độ dự phòng', { fs: 11, fill: muted });
  s += b(x + w - 46, y + 16, 28, 30, '×', { fs: 14, rx: 8 });
  s += l(x, y + 64, x + w, y + 64);

  const bx = x + 16;
  const bw = Math.round(inner * 0.74);
  s += b(bx, y + 84, bw, 84, '', { fill: '#f3f7f4', stroke: '#dbe7de', rx: 14 });
  s += t(bx + 14, y + 110, 'Xin chào! Mình là Trợ lý Xanh.', { fs: 11.5 });
  s += t(bx + 14, y + 130, 'Hỏi về AQI, PM2.5, COD, tái chế', { fs: 11.5 });
  s += t(bx + 14, y + 148, 'hoặc cách dùng mô hình môi trường.', { fs: 11.5 });

  const uw = Math.round(inner * 0.55);
  const uy = y + 184;
  s += b(x + w - 16 - uw, uy, uw, 42, 'AQI mới nhất', { fs: 11.5, fill: '#e5e7eb', rx: 14 });

  const by2 = uy + 58;
  s += b(bx, by2, Math.round(inner * 0.8), 96, '', { fill: '#f3f7f4', stroke: '#dbe7de', rx: 14 });
  s += t(bx + 14, by2 + 24, 'Số liệu demo mới nhất (không thời gian thực):', { fs: 11 });
  s += t(bx + 14, by2 + 46, '• Cầu Giấy: AQI 121 – Kém', { fs: 11.5 });
  s += t(bx + 14, by2 + 66, '• Hà Đông: AQI 88 – Trung bình', { fs: 11.5 });
  s += t(bx + 14, by2 + 86, '• Long Biên: AQI 75 – Trung bình', { fs: 11.5 });

  const chips = ['AQI mới nhất', 'AQI là gì?', 'Xử lý pin cũ thế nào?'];
  const cy2 = y + h - 190;
  let cx2 = x + 16;
  chips.forEach((label) => {
    const cw2 = Math.round(14 + label.length * 6.2);
    s += b(cx2, cy2, cw2, 30, label, { fs: 10, rx: 15 });
    cx2 += cw2 + 8;
  });
  s += l(x, cy2 - 12, x + w, cy2 - 12);

  const fy = y + h - 146;
  s += b(x + 16, fy, w - 16 - 92 - 8 - 16, 40, 'Hỏi về AQI, tái chế…', { fs: 11, align: 'left', rx: 12 });
  s += b(x + w - 16 - 92, fy, 92, 40, 'Gửi', { fs: 12, fill: soft2, rx: 12 });

  if (w < 380) {
    s += t(x + 16, fy + 60, 'Gemini hỗ trợ · có chế độ dự phòng', { fs: 9, fill: muted });
    s += t(x + 16, fy + 74, 'bằng dữ liệu GreenLesson.', { fs: 9, fill: muted });
  } else {
    s += t(x + 16, fy + 64, 'Gemini hỗ trợ · có chế độ dự phòng bằng dữ liệu GreenLesson.', { fs: 10, fill: muted });
  }
  return s;
}

function assistantFrame() {
  const ch = chrome('guest');
  let s = ch.svg;
  s += t(ch.cx, 116, '01 · Trang chủ (khung nền) + Trợ lý Xanh (chatbot)', { fs: 22, weight: '700', fill: ink });
  s += t(ch.cx, 140, 'Wireframe lo-fi · khung dùng chung mở từ nút nổi góc phải dưới', { fs: 12, fill: muted });
  s += b(ch.cx, 164, ch.cw, 236, 'Hero: “Học Khoa học môi trường qua dữ liệu thật”\n[mô hình 3D] · [Xem bản tin] · [Cẩm nang tái chế]', { fs: 13 });
  const half = Math.round(ch.cw * 0.48);
  s += b(ch.cx, 416, half, 150, 'Lộ trình 4 chặng', { fs: 13 });
  s += b(ch.cx + Math.round(ch.cw * 0.5), 416, Math.round(ch.cw * 0.5), 150, 'Mô hình môi trường tương tác', { fs: 13 });
  s += b(ch.cx, 582, ch.cw, 150, 'Bản tin ô nhiễm + bộ lọc AQI', { fs: 13 });
  s += b(ch.cx, 748, ch.cw, 120, 'Cẩm nang tái chế', { fs: 13 });

  s += '<rect x="0" y="72" width="' + W + '" height="' + (H - 72) + '" fill="#0f172a" opacity="0.28"/>';

  const items = [
    'Nút nổi góc phải dưới, aria-expanded + aria-label',
    'Tiêu đề “Trợ lý Xanh” + dòng “Gemini hỗ trợ · dự phòng”',
    'Bong bóng trợ lý: đoạn văn + danh sách gạch đầu dòng',
    'Bong bóng người hỏi, căn phải, màu đậm hơn',
    'Chip gợi ý 4 câu mẫu, cuộn ngang trên mobile',
    'Ô nhập + nút gửi, kèm dòng ghi chú Gemini',
    'Trạng thái: “Đang kiểm tra Gemini…”, lỗi → dự phòng',
  ];
  s += b(64, 200, 420, 84 + items.length * 34, '', { fill: '#ffffff', rx: 12 });
  s += t(84, 236, 'Khung dùng chung · Trợ lý Xanh (chatbot)', { fs: 16, weight: '700', fill: ink });
  items.forEach((it, i) => {
    const yy = 276 + i * 34;
    s += '<circle cx="96" cy="' + (yy - 4) + '" r="10" fill="' + soft2 + '" stroke="' + line + '"/>';
    s += t(96, yy, String(i + 1), { fs: 11, weight: '700', anchor: 'middle', fill: ink });
    s += t(118, yy, it, { fs: 12 });
  });

  s += assistantPanel(980, 236, 400, 640);
  s += b(1224, 892, 156, 42, 'Hỏi Trợ lý Xanh', { fill: '#ffffff', rx: 21, fs: 12 });
  s += t(972, 950, 'Khi đóng: chỉ còn nút “Hỏi Trợ lý Xanh” ở góc phải dưới', { fs: 11, anchor: 'end', fill: '#ffffff' });
  return svgWrap(W, H, s);
}

function assistantMobileFrame() {
  let s = '<rect x="0" y="0" width="375" height="56" fill="#ffffff"/>' + l(0, 56, 375, 56);
  s += b(16, 14, 28, 28, '', { fill: soft2, rx: 6 });
  s += t(54, 35, 'GreenLesson', { fs: 14, weight: '700', fill: ink });
  s += t(355, 35, '☰', { fs: 18, anchor: 'end', fill: muted });
  s += t(16, 84, 'Trợ lý Xanh · mobile', { fs: 16, weight: '700', fill: ink });
  s += t(16, 104, 'mobile 375px · panel rộng theo màn hình, chừa 12px hai bên', { fs: 11, fill: muted });
  s += assistantPanel(16, 120, 343, 600);
  s += b(375 - 16 - 150, 736, 150, 42, 'Hỏi Trợ lý Xanh', { rx: 21, fs: 12 });
  s += t(16, 800, 'Chiều cao panel tối đa 100vh − 96px để không che mất ô nhập', { fs: 10, fill: muted });
  return svgWrap(375, 812, s);
}

// 01e – Trò chơi phân loại rác (màn bổ trợ)
function gameFrame() {
  return page({ role: 'guest', title: '01e · Trò chơi phân loại rác (trang riêng)', note: 'pages/visitor-recycle-game.html · kéo–thả 4 thùng · tính điểm, đếm thời gian, bảng xếp hạng LocalStorage · header theo trạng thái đăng nhập', body: (x, y, w) => {
    const gy = y + 92;
    const gh = 392;
    const stageW = Math.round(w * 0.64);
    const sideW = w - stageW - 16;
    const sx = x + 20;
    const iw = stageW - 40;

    let s = b(x, y, w, 76, 'Eyebrow: Điểm nhấn tương tác · Màn bổ trợ      H1: Trò chơi phân loại rác\nChip: "Điểm cao nhất của bạn: 90 · 1 lượt đã lưu"      4 thùng: Hữu cơ · Tái chế · Còn lại · Nguy hại', { align: 'left', fs: 12, fill: '#fbfdff', rx: 12 });

    s += b(x, gy, stageW, gh, '', { fill: '#ffffff', stroke: line, rx: 14 });
    const cellW = (iw - 3 * 10) / 4;
    [['Điểm', '0'], ['Thời gian', '60 giây'], ['Chuỗi', '0'], ['Đúng / Sai', '0 / 0']].forEach((cd, i) => {
      s += b(sx + i * (cellW + 10), gy + 18, cellW, 52, cd[0] + '\n' + cd[1], { fs: 11, fill: '#f8fafc', rx: 10 });
    });
    s += b(sx, gy + 80, iw, 10, '', { fill: soft2, stroke: 'none', rx: 5 });
    s += b(sx, gy + 80, Math.round(iw * 0.7), 10, '', { fill: '#86efac', stroke: 'none', rx: 5 });
    s += t(sx, gy + 110, 'Còn 42 giây — chọn thùng cho từng món rác.  Sai → "−4 điểm, −3 giây" (dưới 10 giây: thanh chuyển đỏ)', { fs: 11, fill: muted });

    s += t(sx, gy + 134, 'Khay rác · 4 thẻ (kéo thả, hoặc bấm chọn rồi bấm thùng, hoặc Tab + Enter)', { fs: 11, weight: '700', fill: ink });
    const tw = (iw - 3 * 10) / 4;
    ['Vỏ trứng', 'Chai nhựa PET', 'Khăn giấy đã dùng', 'Pin tiểu đã hết'].forEach((lb, i) => {
      s += b(sx + i * (tw + 10), gy + 144, tw, 56, lb + '\n' + (i === 1 ? 'Đang chọn · bấm vào thùng' : 'Kéo hoặc bấm'), { fs: 10, rx: 10, fill: i === 1 ? '#e5e7eb' : '#ffffff', color: ink });
    });

    s += t(sx, gy + 224, 'Bốn thùng — sáng viền khi đang chọn món rác, đậm lên khi kéo đè', { fs: 11, weight: '700', fill: ink });
    const bw2 = (iw - 3 * 10) / 4;
    [['Rác hữu cơ\nThức ăn, lá cây, vỏ quả'], ['Rác tái chế\nGiấy, nhựa, kim loại'], ['Rác còn lại\nKhăn giấy, xốp, nilon bẩn'], ['Nguy hại\nPin, bóng đèn, thuốc']].forEach((bn, i) => {
      s += b(sx + i * (bw2 + 10), gy + 234, bw2, 72, bn[0] + '\n' + bn[1], { fs: 10, rx: 12, fill: i === 0 ? '#f0fdf4' : '#ffffff', color: ink });
    });
    s += b(sx, gy + 318, iw, 56, 'Phản hồi (aria-live): "Đúng! +14 điểm (gồm 4 điểm chuỗi)" · sai → "Thùng đúng: Rác còn lại" + vì sao, rác ở lại khay', { align: 'left', fs: 10, fill: '#f8fafc', rx: 10 });

    const px2 = x + stageW + 16 + 20;
    const pw = sideW - 40;
    s += b(x + stageW + 16, gy, sideW, gh, '', { fill: '#ffffff', stroke: line, rx: 14 });
    s += b(px2, gy + 18, (pw - 10) / 2, 32, 'Bắt đầu vòng chơi', { fs: 10, fill: soft2, color: ink });
    s += b(px2 + (pw - 10) / 2 + 10, gy + 18, (pw - 10) / 2, 32, 'Tạm dừng', { fs: 10 });
    s += b(px2, gy + 58, pw, 32, 'Chơi lại', { fs: 10 });
    s += t(px2, gy + 118, 'Luật chơi', { fs: 12, weight: '700', fill: ink });
    ['60 giây mỗi vòng — hết giờ là dừng', 'Đúng +10, chuỗi cho tối đa +10 thưởng', 'Sai −4 điểm và −3 giây', 'Kéo thả · bấm chọn · Tab + Enter'].forEach((rl, i) => {
      s += t(px2, gy + 140 + i * 20, '• ' + rl, { fs: 10, fill: muted });
    });
    s += t(px2, gy + 236, 'Gợi ý nhanh 4 thùng (sinh từ danh mục 30 món rác)', { fs: 12, weight: '700', fill: ink });
    ['Hữu cơ: cơm thừa, vỏ trứng, bã cà phê', 'Tái chế: chai PET, carton, lon nhôm', 'Còn lại: khăn giấy, hộp xốp, lốp xe', 'Nguy hại: pin, bóng đèn, thuốc hết hạn'].forEach((gl, i) => {
      s += b(px2, gy + 248 + i * 34, pw, 30, gl, { fs: 10, align: 'left', fill: '#f8fafc', color: ink, rx: 8 });
    });

    const ry2 = gy + gh + 14;
    s += b(x, ry2, w, 150, '', { fill: '#fbfdff', stroke: line, rx: 14 });
    s += t(x + 20, ry2 + 32, 'Khung kết quả (chỉ hiện khi hết giờ) — 90 điểm · "Khá — nắm được nhóm chính"', { fs: 13, weight: '700', fill: ink });
    const statW = (w - 40 - 3 * 10) / 4;
    [['Đúng', '10 món'], ['Sai', '4 món'], ['Chính xác', '71 %'], ['Chuỗi dài nhất', '6']].forEach((st, i) => {
      s += b(x + 20 + i * (statW + 10), ry2 + 44, statW, 40, st[0] + ': ' + st[1], { fs: 11, fill: '#ffffff', rx: 10 });
    });
    s += b(x + 20, ry2 + 96, 280, 34, 'Tên hiển thị (đã điền theo tài khoản)', { fs: 10, align: 'left', fill: '#ffffff' });
    s += b(x + 312, ry2 + 96, 200, 34, 'Lưu vào bảng xếp hạng', { fs: 10, fill: soft2, color: ink });
    s += b(x + 524, ry2 + 96, 120, 34, 'Chơi lại', { fs: 10 });
    s += t(x + 666, ry2 + 118, '"Đã lưu ở vị trí #1 của bảng xếp hạng."', { fs: 11, fill: muted });

    const by = ry2 + 164;
    s += t(x, by, 'Bảng xếp hạng · top 10 trên máy này (LocalStorage) — [Xoá bảng xếp hạng]', { fs: 14, weight: '700', fill: ink });
    s += table(x, by + 12, w, [
      { label: '#', w: 0.06 }, { label: 'Người chơi', w: 0.26 }, { label: 'Điểm', w: 0.13 },
      { label: 'Đúng', w: 0.13 }, { label: 'Chính xác', w: 0.16 }, { label: 'Lúc', w: 0.26 },
    ], [
      ['1', 'Nguyễn Văn A', '90', '10/14', '71%', '16:48 02-12'],
      ['2', 'Trần Thị B', '72', '9/12', '75%', '16:20 02-12'],
      ['3', 'Lê Văn C', '58', '7/9', '78%', '15:55 02-12'],
    ], 28);
    s += t(x, by + 158, 'Bảng rỗng: "Chưa có lượt chơi nào được lưu." · điểm không gửi đi đâu, không so giữa các thiết bị', { fs: 11, fill: muted });
    return s;
  } });
}

let count = 0;
fs.writeFileSync(path.join(OUT, '00-sitemap.svg'), sitemap(), 'utf8');
count++;for (const sc of screens) {
  ACTIVE_ID = ACTIVE[sc.file.slice(0, 2)] == null ? 0 : ACTIVE[sc.file.slice(0, 2)];
  fs.writeFileSync(path.join(OUT, sc.file), sc.build(), 'utf8');
  count++;
}
for (const tp of trackPages) {
  fs.writeFileSync(path.join(OUT, tp.file), trackFrame(tp), 'utf8');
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
fs.writeFileSync(path.join(OUT, 'game-01-phan-loai-rac.svg'), gameFrame(), 'utf8');
count++;
console.log('Generated ' + count + ' wireframe SVG files in ' + OUT);
