# GreenLesson – Hệ thống hỗ trợ giảng dạy và học tập môn Khoa học môi trường

- **Môn học:** CSE122 – Phát triển ứng dụng web cơ bản
- **Mã đề tài:** BTL-30
- **Nhóm:** 30 – 3 sinh viên
- **Loại sản phẩm:** Web frontend nhiều vai trò (nguyên mẫu), dữ liệu qua mock API (JSON Server / LocalStorage)
- **Trạng thái hiện tại:** Mốc 1 – Chốt đề tài, phân tích nghiệp vụ, thiết kế Figma, chuẩn bị kho mã nguồn. Đã chạy được: trang chủ, đăng nhập, đăng ký và widget trợ lý hỏi đáp mô phỏng.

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
- Bản demo: https://caungoc0712.github.io/cse122-greenlesson-team30/ (GitHub Pages, build từ `main`)
- Video OBS giảng giải: cập nhật ở Mốc 4

## Tài liệu

| Tệp | Nội dung |
|---|---|
| `docs/project-proposal.md` | Đề xuất dự án: ngữ cảnh, vấn đề, mục tiêu, phạm vi |
| `docs/team-assignment.md` | Phân công thành viên, trách nhiệm chéo, quy ước Git |
| `docs/screen-list.md` | Bảng kiểm kê 24 màn hình, CRUD, trạng thái, người phụ trách |
| `design/figma-link.txt` | Link thiết kế Figma và phạm vi đã thiết kế |
| `design/wireframes/` | Bộ SVG sitemap + 16 wireframe desktop + 5 mobile (sinh lại bằng `node design/generate-wireframes.mjs`) |
| `docs/ai-usage-report.md` | Khai báo sử dụng AI (hoàn thiện ở Mốc 4) |

## Cấu trúc kho mã nguồn

```text
project-root/
├── README.md
├── index.html           # Trang chủ / Course Overview (màn Khách)
├── docs/                # tài liệu dự án
├── design/              # link thiết kế Figma + bộ wireframe SVG
├── pages/               # HTML các màn con (hiện có login, register; còn lại ở Mốc 2)
├── assets/
│   ├── data/            # db.json, dữ liệu mẫu
│   └── images/          # hình ảnh, icon
├── css/                 # style.css (design system), responsive.css
├── js/                  # main.js, api.js, layout.js, model.js, login.js, register.js, assistant.js
│   └── modules/         # (Mốc 2–3) chart.js, aqi.js, sim.js, stepper.js
```

## Cách chạy (cập nhật dần theo mốc)

1. Mở thư mục dự án bằng VS Code.
2. Cài extension **Live Server**, chuột phải `index.html` ở thư mục gốc → *Open with Live Server*.
   Không mở HTML bằng cách nhấp đúp vì trình duyệt sẽ chặn gọi API (lỗi `file://`).
3. Từ Mốc 3, chạy mock API (nếu dùng chế độ server): `npx json-server assets/data/db.json --port 3000`.

## Quy ước làm việc

- Nhánh: `main` (phát hành) → `dev` (tích hợp) → `feature/<mã-thẻ>-<tên-ngắn>`.
  Nhánh mặc định trên GitHub là `dev`; `main` được cập nhật bằng fast-forward từ `dev` khi chốt mốc.
- Commit theo Conventional Commits: `feat:`, `fix:`, `style:`, `docs:`, `refactor:`.
  Không dùng `update`, `done`, `final`, `fix code`.
- Không viết CSS inline; toàn bộ style nằm trong `css/`.
- Mọi màn hình phải render dữ liệu qua `js/api.js`, không hard-code nội dung trong HTML.
