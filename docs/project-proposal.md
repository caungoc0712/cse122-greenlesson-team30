# Đề xuất dự án – GreenLesson

## 1. Thông tin chung

| Hạng mục | Nội dung |
|---|---|
| Tên sản phẩm | GreenLesson – Hệ thống hỗ trợ giảng dạy và học tập môn Khoa học môi trường |
| Mã đề tài | BTL-30 |
| Học phần | CSE122 – Phát triển ứng dụng web cơ bản |
| Nhóm thực hiện | 30 – 3 sinh viên |
| Loại sản phẩm | Web frontend nhiều vai trò (nguyên mẫu), CRUD, responsive, tương tác JavaScript |
| Dữ liệu | Mock API: JSON Server / LocalStorage, kèm `db.json` |
| Kho mã nguồn | https://github.com/caungoc0712/cse122-greenlesson-team30 |
| Thiết kế | https://www.figma.com/design/YxtRG4xEu3lX9QEk8YzP8X/GreenLesson-%E2%80%93-Wireframe |

## 2. Ngữ cảnh

Khoa học môi trường là môn nền tảng của các ngành môi trường, tài nguyên, nông nghiệp và quản lý. Việc dạy – học hiện chủ yếu dựa trên giáo trình giấy và số liệu in sẵn nên sinh viên khó phân tích chuỗi chỉ số ô nhiễm (AQI, PM2.5, COD, BOD), khó hình dung tác động sinh thái và đề xuất giải pháp giảm thiểu/tái chế. Dữ liệu cảm biến môi trường rời rạc, chưa có kênh trực quan để theo dõi và phân tích phục vụ học tập.

## 3. Vấn đề người dùng

- **P1.** Sinh viên khó hình dung và phân tích chuỗi số liệu chỉ số ô nhiễm theo thời gian.
- **P2.** Ngưỡng an toàn, quy chuẩn môi trường và giải pháp tái chế nằm rải rác, thiếu kênh học trực quan.
- **P3.** Giảng viên mất nhiều công chấm bài nghiên cứu tình huống và khó phản hồi sớm.
- **P4.** Sinh viên không có công cụ theo dõi dashboard cảm biến để kiểm chứng giải pháp giảm ô nhiễm/tái chế.

## 4. Mục tiêu

- **O1.** Xây dựng hành trình người dùng rõ ràng cho 4 vai trò: Khách, Sinh viên, Giảng viên, Quản trị viên.
- **O2.** Thiết kế đầy đủ 24 màn hình theo bảng kiểm kê (`docs/screen-list.md`).
- **O3.** Thể hiện CRUD/trạng thái nghiệp vụ cho: bài giảng, trạm cảm biến, số liệu đo, bài tập, bài nộp, hướng dẫn tái chế, tài khoản.
- **O4.** Dùng JavaScript thuần (DOM, sự kiện, Canvas) cho dashboard, biểu đồ, tìm kiếm, lọc, kiểm tra hợp lệ.
- **O5.** Dữ liệu qua mock API với `db.json`; `api.js` chạy được cả khi dev (json-server) lẫn khi demo tĩnh (LocalStorage).
- **O6.** Tối thiểu 3 cách truyền đạt kiến thức trực quan cho môn Khoa học môi trường (nhóm làm 4).
- **O7.** Quản lý nhóm bằng bảng công việc LMS + Git/GitHub (nhánh, PR, review) + video OBS giảng giải.

## 5. Vai trò người dùng

| Vai trò | Trách nhiệm chính |
|---|---|
| Khách | Xem công khai: giới thiệu môn, bản tin chỉ số ô nhiễm, cẩm nang tái chế |
| Sinh viên | Học bài, theo dõi dashboard cảm biến, làm bài tập, xem điểm và phản hồi |
| Giảng viên | Dựng bài giảng, quản lý trạm cảm biến/bài tập, chấm điểm và phản hồi |
| Quản trị viên | Quản lý tài khoản, duyệt hướng dẫn tái chế, theo dõi báo cáo hệ thống |

## 6. Phạm vi

**Trong phạm vi:**
- Frontend nhiều trang, nhiều vai trò, responsive desktop/mobile.
- Mock API bằng `db.json` + json-server khi phát triển; LocalStorage khi demo tĩnh.
- Đăng nhập giả lập (phân quyền theo role lưu trong LocalStorage).

**Ngoài phạm vi:**
- Backend thật, cơ sở dữ liệu thật, xác thực bảo mật thực sự.
- Kết nối cảm biến vật lý hoặc API chất lượng không khí thật.
- Tính năng AI là tùy chọn nâng cao; nhóm chọn cách làm của SV2: chatbot "Trợ lý Xanh" gọi Gemini qua máy chủ local `server.py` (khoá API ở phía máy chủ), tự chuyển sang bộ trả lời dự phòng trên bản deploy tĩnh. Bản mô phỏng bằng quy tắc do SV3 dựng ban đầu đã gỡ.

## 7. Hành trình người dùng tổng quát

```text
Khám phá / đăng nhập theo vai trò
  ↓
Thực hiện nghiệp vụ chính (theo dõi dashboard, làm bài, dựng học liệu)
  ↓
Xem trạng thái / dữ liệu / phản hồi (chỉ số ô nhiễm, điểm, nhận xét)
  ↓
Vai trò vận hành duyệt / xử lý (giảng viên chấm bài, admin duyệt tái chế)
  ↓
Bảng điều khiển / báo cáo / hoàn tất
```

## 8. Giải pháp và công nghệ

- **HTML5** ngữ nghĩa (`header`, `nav`, `main`, `section`, `table`, `form`...).
- **CSS3** thuần với design tokens dùng chung trong `css/style.css`, responsive theo breakpoint 420/760/900/1080px (`css/responsive.css`), kiểm tra ở khung 375/768/1280px. Không viết CSS inline.
- **JavaScript ES6** thuần, chia module: `js/main.js`, `js/api.js`, `js/layout.js`, `js/modules/*`.
- **Dữ liệu:** `db.json` (7 entity) + json-server khi phát triển; chế độ LocalStorage khi deploy tĩnh.
- **Thiết kế:** Figma (sitemap, wireframe low-fi desktop + mobile).
- **Quản lý:** GitHub (main/dev/feature + PR review), bảng công việc LMS, video OBS.

## 9. Bốn cách truyền đạt kiến thức trực quan

| # | Tính năng | Màn hình | Cách học đạt được |
|---|---|---|---|
| 1 | Dashboard ô nhiễm + biểu đồ xu hướng Canvas (dải màu phân hạng, cờ cảnh báo ngưỡng) | `pages/student-sensor-dashboard.html` | Đọc và so sánh chuỗi số liệu theo thời gian |
| 2 | Mô phỏng phân loại tái chế từng bước (kéo thả, phản hồi đúng/sai kèm giải thích) | `pages/student-recycle-sim.html` | Ghi nhớ quy tắc phân loại chủ động |
| 3 | Bản tin ô nhiễm có tooltip ngưỡng an toàn | `pages/visitor-air-quality-news.html` | Nắm quy chuẩn/ngưỡng nhanh |
| 4 | Bài tập nghiên cứu tình huống có lời giải từng bước (stepper) | `pages/student-exercise-do.html` | Rèn tư duy phân tích theo trình tự |

## 10. Dữ liệu (db.json)

| Entity | Trường chính |
|---|---|
| `users` | id, role, name, email, status |
| `lessons` | id, title, topic, summary, content, status, authorId, updatedAt |
| `sensors` | id, name, location, params, status |
| `readings` | id, sensorId, time, aqi, pm25, cod |
| `recycleTips` | id, wasteType, process, feasibility, status |
| `exercises` | id, title, scenario, steps, rubric, solutionSteps, dueAt |
| `submissions` | id, userId, exerciseId, answers, score, feedback, status |

## 11. Kế hoạch 4 mốc

| Mốc | Hạn | Nội dung |
|---|---|---|
| Mốc 1 | 06/12/2026 | Chốt đề tài, repo GitHub, docs, Figma, bảng công việc |
| Mốc 2 | 20/12/2026 | HTML/CSS ngữ nghĩa, responsive, design system, ≥70% màn hình |
| Mốc 3 | 03/01/2027 | JavaScript, mock API, tính năng trực quan, nghiệp vụ đầu-cuối |
| Mốc 4 | 15/01/2027 | Video OBS, báo cáo AI, kiểm thử, deploy demo công khai |

## 12. Tiêu chí thành công

- Đủ 24 màn hình đúng tên tệp, điều hướng nhất quán, responsive.
- CRUD chạy thật trên dữ liệu mock cho cả 4 vai trò.
- Đủ 4 tính năng trực quan hóa kiến thức (mức tối thiểu của đề là 3).
- Mỗi màn hình có video OBS giảng giải và mỗi thành viên làm lại được phần mình.
- Repo có nhánh, PR, review; bảng công việc cập nhật theo từng mốc.
