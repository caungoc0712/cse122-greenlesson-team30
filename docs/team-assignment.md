# Phân công nhóm – GreenLesson (BTL-30, CSE122)

## 1. Thành viên và vai trò

| Mã | Họ tên | Vai trò chính | Màn hình phụ trách | Trách nhiệm chéo |
|---|---|---|---|---|
| SV1 | Nguyễn Tuấn Việt | Khách + Sinh viên | 3 màn khách, 5 màn sinh viên | Chuyên gia Canvas/biểu đồ (`js/modules/chart.js`), responsive dashboard |
| SV2 | Nguyễn Văn Anh Tuấn | Giảng viên | 5 màn giảng viên | Tầng dữ liệu (`db.json`, `js/api.js`, module phân hạng AQI), review PR của SV1 và SV3 |
| SV3 | Phạm Hải Đăng | Quản trị viên + Tích hợp | 3 màn admin, 8 màn dùng chung | Design system (`css/style.css`), layout/nav chung (`js/layout.js`), guard phân quyền, audit responsive, phát hành `main`, deploy |

**Nguyên tắc trách nhiệm chéo (đề bắt buộc):**
- Hệ thống thiết kế / điều hướng / khả năng tiếp cận — SV3 chủ trì, cả nhóm tuân theo.
- JavaScript / dữ liệu / tương tác — SV2 chủ trì, cả nhóm viết code JS cho màn của mình.
- Responsive / tích hợp / phát hành / đảm bảo chất lượng — SV3 chủ trì, cả nhóm tự kiểm màn của mình trước khi mở PR.

Mỗi thành viên đều phải: tự làm ít nhất 1 luồng end-to-end (mockup → HTML → CSS → JS → dữ liệu → responsive → nhánh Git → PR → video OBS) và **giảng giải, làm lại được** phần mình phụ trách.

> **Ghi chú thay đổi:** hạng mục trợ lý hỏi đáp (tính năng nâng cao) ban đầu giao cho SV3. SV3 làm bản chạy theo bộ quy tắc, SV2 làm song song bản chatbot gọi Gemini qua `server.py`. Nhóm chạy thử cả hai và thống nhất chọn bản của SV2; bản của SV3 đã gỡ khỏi mã nguồn. Chi tiết ghi ở `docs/ai-usage-report.md`.

## 2. Danh sách màn hình theo người

Xem bảng đầy đủ trong `docs/screen-list.md`. Tóm tắt:

- **SV1 (8 màn):** `index.html`, `visitor-air-quality-news.html`, `visitor-recycle-guide.html`, `student-dashboard.html`, `student-lesson-view.html`, `student-sensor-dashboard.html`, `student-exercise-do.html`, `student-recycle-sim.html`
- **SV2 (5 màn):** `teacher-dashboard.html`, `teacher-lesson-manage.html`, `teacher-station-manage.html`, `teacher-exercise-build.html`, `teacher-grading.html`
- **SV3 (11 màn):** `admin-dashboard.html`, `admin-user-management.html`, `admin-recycle-management.html`, `login.html`, `register.html`, `forgot-password.html`, `profile.html`, `settings.html`, `notifications.html`, `403.html`, `404.html`

## 3. Quy trình Git bắt buộc

```text
Thẻ công việc (Todo) → nhánh feature/... → code → commit chuẩn → push
→ mở Pull Request vào dev → review (≥1 người, không phải tác giả) → merge dev
→ kiểm thử trên dev → mở PR phát hành dev → main khi cần lên Pages hoặc chốt mốc
```

- Nhánh: `main`, `dev`, `feature/<mã-thẻ>-<tên-ngắn>` (ví dụ `feature/c12-sensor-dashboard`).
- Commit theo Conventional Commits:
  - `feat: add sensor dashboard layout`
  - `style: responsive dashboard grid for mobile`
  - `fix: validate empty reading form`
  - `docs: add screen list and figma link`
  - `refactor: split chart drawing into module`
- **Không chấp nhận** commit kiểu: `update`, `done`, `final`, `fix code`.
- Mỗi PR phải ghi: mã thẻ, màn hình/tệp thay đổi, cách kiểm tra, ảnh chụp hoặc link video ngắn.
- Không commit trực tiếp vào `main`; chỉ đưa code lên `main` bằng PR phát hành (GitHub Pages build từ `main`).

## 4. Quy ước đặt tên

- Tệp HTML: đúng danh sách trong `docs/screen-list.md`, đặt trong `pages/`.
- CSS: `css/style.css` (design system), `css/responsive.css`. Không CSS inline.
- JS: `js/main.js`, `js/api.js`, `js/layout.js`, `js/model.js`, `js/chatbot.js`, `js/login.js`, `js/register.js`, `js/modules/<ten-module>.js`. Chatbot có thêm máy chủ local `server.py`.
- Video OBS: `SV1-01-index.mp4`, `SV1-02-visitor-air-quality-news.mp4`, `SV2-01-teacher-dashboard.mp4`...

## 5. Nhịp làm việc

- Họp nhóm 2 buổi/tuần (đầu tuần chốt việc, cuối tuần review chéo).
- Mỗi mốc: hoàn thành nội bộ sớm 1 ngày so với hạn LMS.
- Cập nhật thẻ công việc trên LMS mỗi khi chuyển trạng thái: Todo → Doing → Review → Done, kèm link nhánh/PR.

## 6. Định nghĩa hoàn thành mỗi màn hình

- [ ] Có wireframe Figma
- [ ] HTML ngữ nghĩa
- [ ] CSS đầy đủ + responsive
- [ ] Tương tác JavaScript có ý nghĩa
- [ ] Kiểm tra hợp lệ biểu mẫu
- [ ] Dữ liệu render qua mock API (`js/api.js`)
- [ ] Đủ trạng thái: Rỗng / Đang tải / Thành công / Lỗi (và trạng thái nghiệp vụ riêng nếu có)
- [ ] Tiếp cận cơ bản: label cho input, focus rõ ràng, alt ảnh, tương phản màu
- [ ] PR được review, merge vào `dev`
- [ ] Video OBS giảng giải + chứng minh làm lại được
- [ ] README/bảng kiểm kê cập nhật
