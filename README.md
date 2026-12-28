# GreenLesson – Hệ thống hỗ trợ giảng dạy và học tập môn Khoa học môi trường

- **Môn học:** CSE122 – Phát triển ứng dụng web cơ bản
- **Mã đề tài:** BTL-30
- **Nhóm:** 30 – 3 sinh viên
- **Loại sản phẩm:** Web frontend nhiều vai trò (nguyên mẫu), bản tin không khí qua Open-Meteo/CAMS và dữ liệu nghiệp vụ qua JSON Server / LocalStorage
- **Trạng thái hiện tại:** Mốc 1 – Chốt đề tài, phân tích nghiệp vụ, thiết kế Figma, chuẩn bị kho mã nguồn. Đã chạy được: trang chủ (4 thẻ chặng học, mỗi chặng là một trang riêng gồm lý thuyết tương tác + kiểm tra 15 câu, kèm chatbot Trợ lý Xanh và bản tin chất lượng không khí), đăng nhập, đăng ký, trò chơi phân loại rác (kéo–thả 4 thùng, tính điểm, đồng hồ 60 giây, bảng xếp hạng trên máy).

## Thành viên

| Thành viên | Vai trò chính | Màn hình phụ trách |
|---|---|---|
| SV1 – Nguyễn Tuấn Việt | Khách + Sinh viên | 8 màn (3 khách, 5 sinh viên), biểu đồ Canvas |
| SV2 – Nguyễn Văn Anh Tuấn | Giảng viên | 5 màn giảng viên, tầng dữ liệu (db.json, api.js), review PR |
| SV3 – Phạm Hải Đăng | Quản trị viên + Tích hợp | 3 màn admin, 8 màn dùng chung, layout chung, deploy |

Chi tiết phân công: `docs/team-assignment.md`.

## Liên kết

- Kho mã nguồn: https://github.com/caungoc0712/cse122-greenlesson-team30
- Thiết kế Figma: https://www.figma.com/design/LC1OOwj3gXjbOKtvvtlL51/GreenLesson-%E2%80%93-Wireframe (đã mở quyền xem)
- Bản demo: https://caungoc0712.github.io/cse122-greenlesson-team30/ (GitHub Pages, build từ `main`; chatbot dùng bộ trả lời dự phòng vì không có máy chủ Gemini)
- Video OBS giảng giải: cập nhật ở Mốc 4

## Tài liệu

| Tệp | Nội dung |
|---|---|
| `docs/project-proposal.md` | Đề xuất dự án: ngữ cảnh, vấn đề, mục tiêu, phạm vi |
| `docs/team-assignment.md` | Phân công thành viên, trách nhiệm chéo, quy ước Git |
| `docs/screen-list.md` | Bảng kiểm kê 24 màn hình, CRUD, trạng thái, người phụ trách |
| `design/figma-link.txt` | Link thiết kế Figma và phạm vi đã thiết kế |
| `design/wireframes/` | Bộ SVG 42 tệp: 1 sitemap + 1 sơ đồ luồng + 18 desktop nghiệp vụ (01–16, 06b, 08a Thẻ ghi nhớ) + 9 desktop dùng chung (17–24, 17b) + 6 desktop bổ trợ (4 trang chặng, trò chơi, trợ lý) + 7 mobile (sinh lại bằng `node design/generate-wireframes.mjs`) |
| `docs/ai-usage-report.md` | Khai báo sử dụng AI (hoàn thiện ở Mốc 4) |

## Cấu trúc kho mã nguồn

```text
project-root/
├── README.md
├── index.html           # Trang chủ / Course Overview (màn Khách)
├── docs/                # tài liệu dự án
├── design/              # link thiết kế Figma + bộ wireframe SVG
├── pages/               # HTML các màn con (login, register + 4 trang chặng học + trò chơi phân loại rác; các màn còn lại ở Mốc 2)
├── assets/
│   ├── data/            # db.json, dữ liệu mẫu
│   └── images/          # hình ảnh, icon
├── css/                 # style.css (design system), responsive.css, chatbot.css
├── js/                  # main.js, api.js, layout.js, session.js, model.js, chatbot.js, login.js, register.js, recycle-game.js
│   └── modules/         # tracks.js (đã có) · chart.js, aqi.js, sim.js, stepper.js (Mốc 2–3)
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

Bản tin chất lượng không khí dùng endpoint `/api/air-quality`, lấy US AQI, PM2.5, PM10 và NO₂ từ mô hình CAMS Global qua Open-Meteo. Hệ thống truy vấn 30 đô thị tham chiếu phân bố trên khắp Việt Nam, xếp US AQI giảm dần và hiển thị 5 thành phố cao nhất trong các đô thị có dữ liệu hợp lệ; các giá trị bằng nhau được xếp theo tên thành phố. Mỗi thành phố trong top 5 có biểu đồ và bảng US AQI gồm 12 giờ trước, giờ hiện tại và 12 giờ dự báo. Đây là phạm vi tham chiếu cố định, không phải bảng xếp hạng tuyệt đối của toàn bộ mọi thành phố Việt Nam. Máy chủ lưu kết quả 15 phút, dùng lại lần tải tốt gần nhất khi upstream gián đoạn; giao diện kiểm tra nguồn mỗi 15 phút. CAMS Global phát hành dự báo mới khoảng 12 giờ/lần; dữ liệu gốc 3 giờ được Open-Meteo nội suy về chu kỳ 1 giờ. Đây là dữ liệu mô hình khu vực có độ phân giải khoảng 45 km, không phải phép đo của trạm mặt đất. Khi chạy bản tĩnh trên GitHub Pages, trình duyệt gọi trực tiếp Open-Meteo và tự chuyển sang dữ liệu lưu/mẫu nếu mất kết nối.

`server.py` phù hợp cho chạy local và demo lớp học. Trước khi đưa endpoint Gemini lên Internet công khai, cần đặt nó sau lớp xác thực và giới hạn lưu lượng của nền tảng triển khai để bảo vệ quota.

### Chạy frontend không có Gemini

1. Mở thư mục dự án bằng VS Code.
2. Cài extension **Live Server**, chuột phải `index.html` ở thư mục gốc → *Open with Live Server*.
   Không mở HTML bằng cách nhấp đúp vì trình duyệt sẽ chặn gọi dữ liệu (lỗi `file://`).
3. Mock API là tùy chọn: `npx json-server assets/data/db.json --port 3000`.

Kiểm thử backend bằng `python3 -m unittest discover -s tests -v`.

## Quy ước làm việc

- Nhánh: `feature/<mã-thẻ>-<tên-ngắn>` → PR vào `dev` (tích hợp) → PR phát hành `dev` → `main` (phát hành).
  Nhánh mặc định trên GitHub là `main` vì GitHub Pages build từ nhánh này; không push thẳng vào `main`.
- Commit theo Conventional Commits: `feat:`, `fix:`, `style:`, `docs:`, `refactor:`.
  Không dùng `update`, `done`, `final`, `fix code`.
- Không viết CSS inline; toàn bộ style nằm trong `css/`.
- Mọi màn hình phải render dữ liệu qua `js/api.js`, không hard-code nội dung trong HTML.
