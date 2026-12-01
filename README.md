# GreenLesson – Hệ thống hỗ trợ giảng dạy và học tập môn Khoa học môi trường

- **Môn học:** CSE122 – Phát triển ứng dụng web cơ bản
- **Mã đề tài:** BTL-30
- **Nhóm:** 30 – 3 sinh viên
- **Loại sản phẩm:** Web frontend nhiều vai trò (nguyên mẫu), dữ liệu qua mock API (JSON Server / LocalStorage)
- **Trạng thái hiện tại:** Mốc 1 – Chốt đề tài, phân tích nghiệp vụ, thiết kế Figma, chuẩn bị kho mã nguồn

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
- Bản demo: cập nhật ở Mốc 4
- Video OBS giảng giải: cập nhật ở Mốc 4

## Tài liệu

| Tệp | Nội dung |
|---|---|
| `docs/project-proposal.md` | Đề xuất dự án: ngữ cảnh, vấn đề, mục tiêu, phạm vi |
| `docs/team-assignment.md` | Phân công thành viên, trách nhiệm chéo, quy ước Git |
| `docs/screen-list.md` | Bảng kiểm kê 24 màn hình, CRUD, trạng thái, người phụ trách |
| `design/figma-link.txt` | Link thiết kế Figma và phạm vi đã thiết kế |
| `docs/ai-usage-report.md` | Khai báo sử dụng AI (hoàn thiện ở Mốc 4) |

## Cấu trúc kho mã nguồn

```text
project-root/
├── README.md
├── index.html           # Trang chủ / Course Overview (màn Khách)
├── docs/                # tài liệu dự án
├── design/              # link thiết kế Figma
├── pages/               # toàn bộ tệp HTML (16 màn nghiệp vụ + 8 màn dùng chung)
├── assets/
│   ├── data/            # db.json, dữ liệu mẫu
│   └── images/          # hình ảnh, icon
├── css/                 # style.css (design system), responsive.css
├── js/                  # main.js, api.js, layout.js
│   └── modules/         # chart.js, aqi.js, sim.js, stepper.js...
└── db.json              # thêm ở Mốc 3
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

## Quy ước làm việc

- Nhánh: `main` (phát hành) → `dev` (tích hợp) → `feature/<mã-thẻ>-<tên-ngắn>`.
- Commit theo Conventional Commits: `feat:`, `fix:`, `style:`, `docs:`, `refactor:`.
  Không dùng `update`, `done`, `final`, `fix code`.
- Không viết CSS inline; toàn bộ style nằm trong `css/`.
- Mọi màn hình phải render dữ liệu qua `js/api.js`, không hard-code nội dung trong HTML.
