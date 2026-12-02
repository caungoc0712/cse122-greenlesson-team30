# Bảng kiểm kê màn hình – GreenLesson

Tổng cộng: **24 màn hình** = 16 màn nghiệp vụ (Khách 3, Sinh viên 5, Giảng viên 5, Quản trị viên 3) + 8 màn dùng chung.

> Ghi chú: Đề tài có hai bảng danh mục hơi lệch nhau (bảng tóm tắt ở phần nguyên tắc phạm vi và bảng chi tiết "Danh sách giao diện nền tảng bắt buộc"). Nhóm chốt theo **bảng chi tiết** (16 màn nghiệp vụ) và bổ sung 8 màn dùng chung; `index.html` đảm nhận vai trò Course Overview để không trùng lặp với màn giới thiệu riêng.

## 1. Khách (3 màn)

| # | Tệp | Giao diện | CRUD | Chức năng chính | Tương tác JS | Trạng thái phải phủ | Người |
|---|---|---|---|---|---|---|---|
| 1 | `index.html` | Trang chủ / Course Overview | R | Giới thiệu môn, lộ trình học 4 chặng (bước lý thuyết tương tác + bước kiểm tra 15 câu), bản tin ô nhiễm mới nhất | Render bản tin từ API, tab chặng, dải AQI, thanh trượt COD→DO, quiz chấm điểm lưu LocalStorage, menu mobile, CTA đăng nhập | Đang tải, Rỗng, Lỗi | SV1 |
| 2 | `pages/visitor-air-quality-news.html` | Air Quality News | R | Bản tin + bảng ngưỡng AQI theo quy chuẩn | Tooltip ngưỡng (hover + focus bàn phím), lọc khu vực | Đang tải, Rỗng (lọc không khớp), Lỗi | SV1 |
| 3 | `pages/visitor-recycle-guide.html` | Recycle Guide | R | Cẩm nang tái chế công khai theo loại chất thải | Tìm kiếm, accordion quy trình xử lý | Đang tải, Rỗng, Lỗi | SV1 |

## 2. Sinh viên (5 màn)

| # | Tệp | Giao diện | CRUD | Chức năng chính | Tương tác JS | Trạng thái phải phủ | Người |
|---|---|---|---|---|---|---|---|
| 4 | `pages/student-dashboard.html` | Dashboard | R | Tiến độ học, điểm mới, cảnh báo ô nhiễm, bài sắp hạn | Render KPI, banner cảnh báo theo ngưỡng AQI, menu bài tập | Đang tải, Rỗng, Lỗi | SV1 |
| 5 | `pages/student-lesson-view.html` | Lesson View | R | Học bài giảng ô nhiễm, sinh thái, biến đổi khí hậu | Mục lục cuộn theo nội dung, đánh dấu hoàn thành, quiz nhanh | Đang tải, Lỗi, Thành công | SV1 |
| 6 | `pages/student-sensor-dashboard.html` | Sensor Dashboard (điểm nhấn) | C/R/U | Thẻ KPI AQI/PM2.5/COD theo trạm, biểu đồ Canvas, bảng số liệu, thêm số liệu đo | Vẽ biểu đồ Canvas + tooltip, lọc trạm/thời gian, form thêm reading + validation | Đang tải, Rỗng (trạm chưa có số liệu), Lỗi, Thành công | SV1 |
| 7 | `pages/student-exercise-do.html` | Exercise Do | C/R/U | Làm bài tập nghiên cứu tình huống theo bước, nộp bài, xem điểm và lời giải | Stepper tiến/lùi, lưu nháp LocalStorage, nộp bài, hiển thị kết quả | Nháp, Đang chờ, Đã chấm, Bị trả lại | SV1 |
| 8 | `pages/student-recycle-sim.html` | Recycle Sim (điểm nhấn) | C/R/U | Mô phỏng phân loại chất thải vào 3 thùng | Kéo thả + bấm chọn, phản hồi đúng/sai kèm giải thích, tính điểm, tổng kết | Thành công (hoàn thành), Đã hủy/làm lại | SV1 |

## 3. Giảng viên (5 màn)

| # | Tệp | Giao diện | CRUD | Chức năng chính | Tương tác JS | Trạng thái phải phủ | Người |
|---|---|---|---|---|---|---|---|
| 9 | `pages/teacher-dashboard.html` | Dashboard | R | Tổng quan lớp, bài chờ chấm, trạm có cảnh báo | Render KPI, mini chart, danh sách việc cần xử lý | Đang tải, Rỗng | SV2 |
| 10 | `pages/teacher-lesson-manage.html` | Lesson Manage | C/R/U/D | Dựng và quản lý bài giảng | Bảng + form modal, lọc trạng thái, lưu trữ (xóa mềm) | Nháp, Đã xuất bản, Lưu trữ, Rỗng | SV2 |
| 11 | `pages/teacher-station-manage.html` | Station Manage | C/R/U/D | Cấu hình trạm cảm biến, xem số liệu gần nhất | Bảng + form cấu hình, xem readings theo trạm, lưu trữ | Đang hoạt động, Lưu trữ, Rỗng | SV2 |
| 12 | `pages/teacher-exercise-build.html` | Exercise Build | C/R/U | Tạo bài tập: đề bài, các bước gợi ý, rubric, lời giải từng bước | Form động thêm/bớt bước, preview đề bài, validation | Nháp, Đã xuất bản | SV2 |
| 13 | `pages/teacher-grading.html` | Grading | C/R/U | Chấm bài nộp, nhận xét, trả điểm | Danh sách bài nộp, panel chi tiết, form điểm 0–10 + nhận xét, confirm | Đang chờ → Đã chấm, Rỗng, Lỗi | SV2 |

## 4. Quản trị viên (3 màn)

| # | Tệp | Giao diện | CRUD | Chức năng chính | Tương tác JS | Trạng thái phải phủ | Người |
|---|---|---|---|---|---|---|---|
| 14 | `pages/admin-dashboard.html` | Dashboard | R | Thống kê tài khoản, bài nộp, hướng dẫn chờ duyệt | Render KPI + biểu đồ phân bố (dùng lại chart module) | Đang tải, Rỗng | SV3 |
| 15 | `pages/admin-user-management.html` | User Management | C/R/U/D | Quản lý tài khoản 4 vai trò | Tìm kiếm, lọc role/trạng thái, tạo tài khoản, khóa/mở | Đang hoạt động, Vô hiệu hóa, Rỗng | SV3 |
| 16 | `pages/admin-recycle-management.html` | Recycle Management | C/R/U/D | Duyệt và quản lý hướng dẫn tái chế | Duyệt/từ chối kèm lý do, sửa nội dung, lưu trữ | Đang chờ, Đã duyệt, Bị từ chối, Lưu trữ | SV3 |

## 5. Dùng chung (8 màn)

| # | Tệp | Giao diện | CRUD | Chức năng chính | Tương tác JS | Trạng thái phải phủ | Người |
|---|---|---|---|---|---|---|---|
| 17 | `pages/login.html` | Đăng nhập | R/C | Đăng nhập giả lập, điều hướng theo vai trò | Validate, hiện lỗi, lưu phiên LocalStorage, guard trang | Lỗi, Vô hiệu hóa (tài khoản bị khóa) | SV3 |
| 18 | `pages/register.html` | Đăng ký | C | Tạo tài khoản sinh viên | Validate trùng email, độ mạnh mật khẩu | Lỗi, Thành công | SV3 |
| 19 | `pages/forgot-password.html` | Quên mật khẩu | C | Yêu cầu khôi phục (mô phỏng) | Validate email, thông báo đã gửi | Thành công, Lỗi | SV3 |
| 20 | `pages/profile.html` | Hồ sơ cá nhân | R/U | Xem và cập nhật thông tin cá nhân | Form cập nhật + validation, toast kết quả | Thành công, Lỗi | SV3 |
| 21 | `pages/settings.html` | Cài đặt | R/U | Tùy chọn hiển thị (giao diện sáng/tối mức cơ bản) | Lưu tùy chọn LocalStorage, áp dụng ngay | Thành công | SV3 |
| 22 | `pages/notifications.html` | Thông báo | R/U | Danh sách thông báo của người dùng | Đánh dấu đã đọc, lọc chưa đọc | Rỗng, Đã đọc hết | SV3 |
| 23 | `pages/403.html` | Không đủ quyền | — | Báo lỗi truy cập sai vai trò | Nút quay lại đúng khu vực theo role | Lỗi | SV3 |
| 24 | `pages/404.html` | Không tìm thấy | — | Báo lỗi đường dẫn | Nút về trang chủ | Lỗi | SV3 |

## 6. Phủ trạng thái bắt buộc (đối chiếu đề)

| Trạng thái | Màn hình thể hiện |
|---|---|
| Đang tải | Tất cả màn đọc dữ liệu (index, news, guide, dashboard các vai trò, grading) |
| Rỗng | Bản tin không khớp lọc; trạm chưa có số liệu; danh sách bài nộp trống; thông báo trống |
| Thành công | Nộp bài; thêm số liệu đo; lưu bài giảng; trả điểm; tạo tài khoản |
| Lỗi | API mất kết nối (tắt json-server); form sai định dạng; đăng nhập sai |
| Vô hiệu hóa | Tài khoản bị khóa (admin), nút bị disable khi form chưa hợp lệ |
| Đang chờ | Bài nộp chờ chấm; hướng dẫn tái chế chờ duyệt |
| Bị từ chối | Bài nộp bị trả lại; hướng dẫn tái chế bị từ chối kèm lý do |
| Hoàn thành | Bài đã chấm; hướng dẫn đã duyệt; mô phỏng tái chế kết thúc; bài giảng đã xuất bản |
| Đã hủy / Lưu trữ | Bài giảng lưu trữ; trạm ngừng hoạt động; lượt mô phỏng làm lại |

## 7. Ánh xạ tính năng trực quan hóa kiến thức

| Tính năng | Màn hình | Ghi chú triển khai |
|---|---|---|
| Lộ trình 4 chặng: lý thuyết tương tác + kiểm tra 15 câu mỗi chặng | `index.html` | Module `js/modules/tracks.js` — tab chặng, dải AQI 5 mức, thanh trượt COD→DO, quiz 60 câu có lời giải; làm bài ở bước riêng (ẩn lý thuyết), tiến độ lưu LocalStorage |
| Biểu đồ xu hướng Canvas + dải ngưỡng | `pages/student-sensor-dashboard.html` | Module `js/modules/chart.js`, hỗ trợ devicePixelRatio, tooltip |
| Mô phỏng phân loại tái chế từng bước | `pages/student-recycle-sim.html` | Kéo thả + click, chấm điểm, giải thích quy tắc |
| Tooltip ngưỡng an toàn | `pages/visitor-air-quality-news.html` | Hover + focus bàn phím, dữ liệu ngưỡng AQI |
| Bài tập stepper có lời giải từng bước | `pages/student-exercise-do.html` | Nhận số liệu → đánh giá → đề xuất giải pháp |

## 8. Định nghĩa hoàn thành chung cho mỗi màn

- [ ] Wireframe Figma (desktop + mobile)
- [ ] HTML ngữ nghĩa trong `pages/`
- [ ] CSS trong `css/` (không inline) + responsive theo breakpoint 420/760/900/1080, kiểm tra ở 375/768/1280
- [ ] Tương tác JavaScript có ý nghĩa
- [ ] Validation biểu mẫu
- [ ] Dữ liệu mock API qua `js/api.js`
- [ ] Trạng thái Rỗng / Đang tải / Thành công / Lỗi (+ trạng thái nghiệp vụ)
- [ ] Tiếp cận cơ bản
- [ ] PR đã review, merge `dev`
- [ ] Video OBS giảng giải
- [ ] Bảng kiểm kê cập nhật

## 9. Tiến độ tại 01/12/2026 (Mốc 1)

Đã có mã chạy được: `index.html` (kèm chatbot Trợ lý Xanh), `pages/login.html`, `pages/register.html`.

Còn lại 21 màn (Khách 2, Sinh viên 5, Giảng viên 5, Admin 3, dùng chung 6) — thuộc Mốc 2 (hạn 20/12/2026). Riêng đăng nhập hiện chuyển về trang chủ; điều hướng theo vai trò hoàn thiện khi có dashboard các vai trò.

Chatbot Trợ lý Xanh là khối bổ sung ngoài 24 màn, đã khai báo trong `docs/ai-usage-report.md` và `design/figma-link.txt`.
