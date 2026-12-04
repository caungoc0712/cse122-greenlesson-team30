# GreenLesson – Hệ thống hỗ trợ giảng dạy và học tập môn Khoa học môi trường

- **Môn học:** CSE122 – Phát triển ứng dụng web cơ bản
- **Mã đề tài:** BTL-30
- **Nhóm:** 30 – 3 sinh viên
- **Loại sản phẩm:** Web frontend nhiều vai trò (nguyên mẫu), dữ liệu qua mock API (JSON Server / LocalStorage)
- **Trạng thái hiện tại:** Mốc 2 – Đã có mã chạy được: trang chủ (4 thẻ chặng học, mỗi chặng là một trang riêng gồm lý thuyết tương tác + kiểm tra 15 câu, kèm chatbot Trợ lý Xanh), đăng nhập, đăng ký, trò chơi phân loại rác (kéo–thả 4 thùng, tính điểm, đồng hồ 60 giây, bảng xếp hạng trên máy) và **8 màn của SV1**: bản tin AQI, cẩm nang tái chế, bảng điều khiển sinh viên, bài giảng kèm quiz, bảng cảm biến (biểu đồ Canvas + thêm/sửa số liệu), bài tập stepper (Nháp → Đang chờ → Đã chấm / Bị trả lại / Đã đóng) và mô phỏng phân loại rác.

## Thành viên

| Thành viên | Vai trò chính | Màn hình phụ trách |
|---|---|---|
| SV1 – Nguyễn Tuấn Việt | Khách + Sinh viên | 8 màn (3 khách, 5 sinh viên), biểu đồ Canvas |
| SV2 – Nguyễn Văn Anh Tuấn | Giảng viên | 5 màn giảng viên, tầng dữ liệu (db.json, api.js), review PR |
| SV3 – Phạm Hải Đăng | Quản trị viên + Tích hợp | 3 màn admin, 8 màn dùng chung, layout chung, deploy |

Chi tiết phân công: `docs/team-assignment.md`.

## Liên kết

- Kho mã nguồn: https://github.com/caungoc0712/cse122-greenlesson-team30
- Thiết kế Figma: https://www.figma.com/design/YxtRG4xEu3lX9QEk8YzP8X/GreenLesson-%E2%80%93-Wireframe (đã mở quyền xem)
- Bản demo: https://caungoc0712.github.io/cse122-greenlesson-team30/ (GitHub Pages, build từ `main`; chatbot dùng bộ trả lời dự phòng vì không có máy chủ Gemini)
- Video OBS giảng giải: cập nhật ở Mốc 4

## Tài liệu

| Tệp | Nội dung |
|---|---|
| `docs/project-proposal.md` | Đề xuất dự án: ngữ cảnh, vấn đề, mục tiêu, phạm vi |
| `docs/team-assignment.md` | Phân công thành viên, trách nhiệm chéo, quy ước Git |
| `docs/screen-list.md` | Bảng kiểm kê 24 màn hình, CRUD, trạng thái, người phụ trách |
| `design/figma-link.txt` | Link thiết kế Figma và phạm vi đã thiết kế |
| `design/wireframes/` | Bộ SVG 38 tệp: sitemap + 22 desktop (16 màn nghiệp vụ + 4 trang chặng + trò chơi + trợ lý) + 8 desktop màn dùng chung + 7 mobile (sinh lại bằng `node design/generate-wireframes.mjs`) |
| `docs/ai-usage-report.md` | Khai báo sử dụng AI (hoàn thiện ở Mốc 4) |

## Cấu trúc kho mã nguồn

```text
project-root/
├── README.md
├── index.html           # Trang chủ / Course Overview (màn Khách)
├── docs/                # tài liệu dự án
├── design/              # link thiết kế Figma + bộ wireframe SVG
├── pages/               # HTML các màn con: login, register, 4 trang chặng học, trò chơi phân loại rác,
│                        # 2 màn khách (visitor-air-quality-news, visitor-recycle-guide),
│                        # 4 màn sinh viên (student-dashboard, student-lesson-view,
│                        # student-sensor-dashboard, student-exercise-do, student-recycle-sim)
├── assets/
│   ├── data/            # db.json, dữ liệu mẫu
│   └── images/          # hình ảnh, icon
├── css/                 # style.css (design system), responsive.css, chatbot.css
├── js/                  # main.js, api.js, layout.js, session.js, model.js, chatbot.js, login.js, register.js,
│   │                    # recycle-game.js, news-page.js, guide-page.js, student-dashboard.js,
│   │                    # lesson-view.js, sensor-dashboard.js, exercise-page.js, sim-page.js
│   └── modules/         # tracks.js · chart.js (biểu đồ Canvas) · aqi.js · ui.js (state rỗng/lỗi) ·
│                        # access.js (guard vai trò) · stepper.js · sim.js
├── server.py            # máy chủ local cho chatbot Gemini
├── tests/               # kiểm thử server.py
└── .env.example         # mẫu cấu hình GEMINI_API_KEY
```

## Cách chạy

### Chạy với Gemini

1. Tạo API key tại [Google AI Studio](https://aistudio.google.com/app/apikey).
2. Sao chép `.env.example` thành `.env`, sau đó điền `GEMINI_API_KEY`. Tệp `.env` đã được Git bỏ qua; không commit hoặc đưa khóa vào JavaScript phía trình duyệt.
3. Chạy `python3 server.py` rồi mở `http://127.0.0.1:4173/`.

Máy chủ dùng Gemini Interactions API với model mặc định `gemini-3.5-flash-lite`. Khi chưa có key, hết quota hoặc mất kết nối, chatbot tự chuyển sang bộ trả lời cục bộ và dữ liệu demo GreenLesson.

`server.py` phù hợp cho chạy local và demo lớp học. Trước khi đưa endpoint Gemini lên Internet công khai, cần đặt nó sau lớp xác thực và giới hạn lưu lượng của nền tảng triển khai để bảo vệ quota.

### Chạy frontend không có Gemini

1. Mở thư mục dự án bằng VS Code.
2. Cài extension **Live Server**, chuột phải `index.html` ở thư mục gốc → *Open with Live Server*.
   Không mở HTML bằng cách nhấp đúp vì trình duyệt sẽ chặn gọi dữ liệu (lỗi `file://`).
3. Mock API là tùy chọn: `npx json-server assets/data/db.json --port 3000`.

Kiểm thử backend bằng `python3 -m unittest discover -s tests -v`.

## Tầng dữ liệu và chạy offline (các màn SV1)

`js/api.js` thử kết nối `http://localhost:3000` trong 700ms. Nếu json-server không chạy, trang đọc thẳng
`assets/data/db.json` rồi cache lại trong `greenlesson-db-v1`; trình console báo lỗi kết nối là bình thường.

Mọi thao tác thêm/sửa đều đi qua cùng một hàm nên dùng được cả hai chế độ:

| Chế độ | Ghi dữ liệu | Đọc lại sau khi F5 |
|---|---|---|
| Có json-server | `POST`/`PATCH` lên máy chủ | Thấy ngay, dùng chung cho cả nhóm |
| Không có máy chủ | `greenlesson-local-rows-v1` (bản ghi mới) + `greenlesson-local-patches-v1` (bản sửa), gộp vào dữ liệu cache trong `applyLocalWrites()` | Vẫn thấy, nhưng chỉ trên máy đang dùng |

Khoá LocalStorage khác: `greenlesson-session` (phiên đăng nhập), `greenlesson-registered-users` (tài khoản tự đăng ký),
`greenlesson-exercise-draft-v1` (nháp bài tập, theo khoá `userId:exerciseId`), `greenlesson-lesson-done-v1` và
`greenlesson-lesson-read-v1` (hoàn thành/mục đã đọc), `greenlesson-track-progress-v1`, `greenlesson-recycle-sim-v1`,
`greenlesson-recycle-game-board-v1`. Nút **"Khôi phục dữ liệu mẫu"** ở màn 4 xoá các khoá do SV1 tạo
(`api.resetLocalData()`), không đụng tới `db.json`.

Tài khoản demo (mật khẩu bất kỳ ≥ 6 ký tự, chưa có hash): `sv1@e.tlu.edu.vn` (sinh viên, đã có bài chấm 8.5 và bài bị trả lại),
`sv4@e.tlu.edu.vn` (sinh viên chưa nộp bài — dùng để quay video luồng Nháp → Nộp), `sv2@e.tlu.edu.vn` (giảng viên),
`2551261000@e.tlu.edu.vn` (quản trị viên). Màn sinh viên chặn bằng `js/modules/access.js` và link đăng nhập mang theo
`?next=<trang>` để quay lại đúng màn sau khi đăng nhập.

## Quy ước làm việc

- Nhánh: `feature/<mã-thẻ>-<tên-ngắn>` → PR vào `dev` (tích hợp) → PR phát hành `dev` → `main` (phát hành).
  Nhánh mặc định trên GitHub là `main` vì GitHub Pages build từ nhánh này; không push thẳng vào `main`.
- Commit theo Conventional Commits: `feat:`, `fix:`, `style:`, `docs:`, `refactor:`.
  Không dùng `update`, `done`, `final`, `fix code`.
- Không viết CSS inline; toàn bộ style nằm trong `css/`.
- Mọi màn hình phải render dữ liệu qua `js/api.js`, không hard-code nội dung trong HTML.
