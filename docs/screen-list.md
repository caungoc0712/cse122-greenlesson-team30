# Bảng kiểm kê màn hình – GreenLesson

Tổng cộng: **24 màn hình** = 16 màn nghiệp vụ (Khách 3, Sinh viên 5, Giảng viên 5, Quản trị viên 3) + 8 màn dùng chung.

> Ghi chú: Đề tài có hai bảng danh mục hơi lệch nhau (bảng tóm tắt ở phần nguyên tắc phạm vi và bảng chi tiết "Danh sách giao diện nền tảng bắt buộc"). Nhóm chốt theo **bảng chi tiết** (16 màn nghiệp vụ) và bổ sung 8 màn dùng chung; `index.html` đảm nhận vai trò Course Overview để không trùng lặp với màn giới thiệu riêng.

## 1. Khách (3 màn)

| # | Tệp | Giao diện | CRUD | Chức năng chính | Tương tác JS | Trạng thái phải phủ | Người |
|---|---|---|---|---|---|---|---|
| 1 | `index.html` | Trang chủ / Course Overview | R | Giới thiệu môn, 4 thẻ chặng học (mỗi chặng mở sang một trang riêng), bản tin ô nhiễm mới nhất | Render bản tin từ API, chip tiến độ đọc LocalStorage, dải AQI, thanh trượt COD→DO, mô hình 3D, menu mobile, CTA đăng nhập, tô sáng mục menu tương ứng với phần đang xem (scrollspy trong `js/layout.js`) | Đang tải, Rỗng, Lỗi | SV1 |
| 2 | `pages/visitor-air-quality-news.html` | Air Quality News | R | Bản tin + bảng ngưỡng AQI theo quy chuẩn | Tooltip ngưỡng (hover + focus bàn phím), lọc khu vực | Đang tải, Rỗng (lọc không khớp), Lỗi | SV1 |
| 3 | `pages/visitor-recycle-guide.html` | Recycle Guide | R | Cẩm nang tái chế công khai theo loại chất thải | Tìm kiếm, accordion quy trình xử lý | Đang tải, Rỗng, Lỗi | SV1 |

## 1A. Màn bổ trợ ngoài danh mục 24 màn bắt buộc

Bốn trang chặng học tách từ `index.html` (mỗi chặng một trang riêng, không gộp 4 chặng vào một tệp) và màn trò chơi phân loại rác. Cùng nhóm với chatbot Trợ lý Xanh: không tính vào con số 24 màn của đề tài.

| # | Tệp | Giao diện | CRUD | Chức năng chính | Tương tác JS | Trạng thái phải phủ | Người |
|---|---|---|---|---|---|---|---|
| 1a | `pages/visitor-track-air-quality.html` | Chặng 1 · Ô nhiễm không khí | R | Lý thuyết AQI/PM2.5 + dải 5 mức, kiểm tra 15 câu | Bước 1/Bước 2 (ẩn lý thuyết khi làm bài), dải AQI bấm được, quiz xáo đáp án, lưu LocalStorage | Chưa làm, Đã làm (Đạt/Cần làm lại) | SV3 |
| 1b | `pages/visitor-track-water.html` | Chặng 2 · Nước và sinh thái | R | COD, DO, phú dưỡng, chuỗi thức ăn + kiểm tra 15 câu | Thanh trượt COD → DO, bước kiểm tra riêng | Chưa làm, Đã làm | SV3 |
| 1c | `pages/visitor-track-climate.html` | Chặng 3 · Biến đổi khí hậu | R | Hiệu ứng nhà kính, khí nhà kính, nước biển dâng + kiểm tra 15 câu | Sơ đồ khí nhà kính, khối số liệu, bước kiểm tra riêng | Chưa làm, Đã làm | SV3 |
| 1d | `pages/visitor-track-recycle.html` | Chặng 4 · Tái chế và giải pháp | R | 3R/5R, vòng đời vật liệu, thời gian phân hủy + kiểm tra 15 câu | Ba thùng phân loại, dải thời gian phân hủy, bước kiểm tra riêng | Chưa làm, Đã làm | SV3 |
| 1e | `pages/visitor-recycle-game.html` | Trò chơi phân loại rác | R (đọc/ghi LocalStorage) | Kéo 30 món rác vào 4 thùng: hữu cơ, tái chế, còn lại, chất thải nguy hại; 60 giây, tính điểm, bảng xếp hạng | Kéo–thả HTML5, bấm chọn rồi bấm thùng, Tab + Enter, điểm chuỗi +2…+10, sai −4 điểm −3 giây, đồng hồ chạy/tạm dừng, lưu top 10 | Chưa chơi, Đang chơi, Hết giờ (đã lưu / chưa vào top 10), bảng rỗng | SV3 |

Trang chủ `index.html` hiển thị 4 thẻ chặng (số thứ tự, mô tả, chip tiến độ, nút "Vào chặng N") và liên kết sang bốn trang trên; đầu mỗi trang chặng có nút quay về `index.html#lo-trinh` và nút sang chặng kế tiếp. Header của trang chặng dùng `js/session.js` (cùng khoá `greenlesson-session` với trang chủ) nên sau khi đăng nhập, nút "Đăng nhập" đổi thành "Chào, <tên>" + "Đăng xuất" ngay trên trang làm bài kiểm tra.

Màn 1e là điểm nhấn tương tác mở từ mục "Trò chơi" trên menu và khối `#tro-choi` ở trang chủ. Trang gồm: bảng thông số (điểm, thời gian, chuỗi, đúng/sai), thanh đồng hồ, khay 4 thẻ rác, 4 thùng, khối phản hồi `aria-live`, bảng điều khiển (bắt đầu / tạm dừng / chơi lại), luật chơi, gợi ý nhanh 4 thùng, khung kết quả và bảng xếp hạng top 10. Điểm, tên người chơi và thời gian lưu trong `greenlesson-recycle-game-board-v1` (LocalStorage của máy đang dùng) — không gửi lên máy chủ nên không so được giữa các thiết bị; danh mục 30 món rác lấy theo cách phân loại phổ biến ở Việt Nam và có ghi chú rằng một số địa phương quy định khác nhau về màu thùng. Màn 08 `student-recycle-sim.html` (SV1, 3 thùng, dữ liệu do giảng viên cấu hình) là màn bắt buộc của đề tài và vẫn giữ nguyên; màn 1e làm cho khách truy cập, nhiều thùng hơn và có bảng xếp hạng, nên hai màn không thay thế nhau.

## 2. Sinh viên (5 màn)

| # | Tệp | Giao diện | CRUD | Chức năng chính | Tương tác JS | Trạng thái phải phủ | Người |
|---|---|---|---|---|---|---|---|
| 4 | `pages/student-dashboard.html` | Dashboard | R | Tiến độ học, điểm mới, cảnh báo ô nhiễm, bài sắp hạn | Render KPI, banner cảnh báo theo ngưỡng AQI, menu bài tập | Đang tải, Rỗng, Lỗi | SV1 |
| 5 | `pages/student-lesson-view.html` | Lesson View | R | Học bài giảng ô nhiễm, sinh thái, biến đổi khí hậu | Mục lục cuộn theo nội dung (IntersectionObserver + dự phòng khi cuộn, có đánh dấu ✓ đã đọc), quiz nhanh phản hồi tức thì, đánh dấu hoàn thành | Đang tải, Lỗi, Thành công | SV1 |
| 6 | `pages/student-sensor-dashboard.html` | Sensor Dashboard (điểm nhấn) | C/R/U | Thẻ KPI AQI/PM2.5/COD theo trạm, biểu đồ Canvas, bảng số liệu, thêm số liệu đo | Vẽ biểu đồ Canvas + tooltip (chuột + phím), lọc trạm/thời gian/khu vực, form thêm–sửa reading + validation, nút khôi phục dữ liệu mẫu | Đang tải, Rỗng (trạm chưa có số liệu), Lỗi, Thành công | SV1 |
| 7 | `pages/student-exercise-do.html` | Exercise Do | C/R/U | Làm bài tập nghiên cứu tình huống theo bước, nộp bài, xem điểm và lời giải | Stepper tiến/lùi, kiểm tra số ký tự tối thiểu, lưu nháp LocalStorage, nộp bài, hiển thị kết quả | Nháp, Đang chờ, Đã chấm, Bị trả lại, Đã đóng | SV1 |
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
| Lộ trình 4 chặng, mỗi chặng một trang riêng: lý thuyết tương tác + 15 câu kiểm tra | `pages/visitor-track-air-quality.html` · `visitor-track-water.html` · `visitor-track-climate.html` · `visitor-track-recycle.html` | Module `js/modules/tracks.js` — cùng một module chạy trên trang chủ (thẻ + chip tiến độ) và trên trang chặng (nút Bước 1/Bước 2, dải AQI 5 mức, thanh trượt COD→DO, quiz 60 câu có lời giải); làm bài ở bước riêng nên lý thuyết bị ẩn, đáp án xáo trộn, tiến độ lưu LocalStorage, trang chủ hiển thị lại kết quả |
| Biểu đồ xu hướng Canvas + dải ngưỡng | `pages/student-sensor-dashboard.html` | Module `js/modules/chart.js`, hỗ trợ devicePixelRatio, tooltip |
| Mô phỏng phân loại tái chế từng bước | `pages/student-recycle-sim.html` | Kéo thả + click, chấm điểm, giải thích quy tắc |
| Trò chơi phân loại rác 4 thùng có điểm, thời gian, bảng xếp hạng | `pages/visitor-recycle-game.html` · khối `#tro-choi` ở `index.html` | Module `js/recycle-game.js`: kéo–thả HTML5 + bấm chọn + Tab/Enter, 30 món rác kèm lý do, điểm chuỗi, trừ điểm và trừ giây khi sai, đồng hồ 60 giây có tạm dừng, bảng xếp hạng top 10 trong LocalStorage |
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

## 9. Tiến độ tại 04/12/2026 (Mốc 1)

Đã có mã chạy được: `index.html` (kèm chatbot Trợ lý Xanh), `pages/login.html`, `pages/register.html`, 4 trang chặng học `pages/visitor-track-*.html` và màn trò chơi `pages/visitor-recycle-game.html` (màn bổ trợ, xem mục 1A).

Về thiết kế: bộ nguồn SVG có **38 frame** (`design/wireframes/`). Đã nhập 30 frame vào file Figma hôm 02/12, chia 5 page — `01 · Sitemap` (1), `02 · Desktop nghiệp vụ` (16 màn 01–16), `03 · Desktop bổ trợ` (4 trang chặng + trò chơi), `04 · Di động` (6 frame 375px), `05 · Trợ lý Xanh` (2 frame chatbot). Tám frame màn dùng chung 17–24 (`17-login` … `24-404`) thêm hôm 04/12, **còn chờ nhập vào page `06 · Desktop dùng chung`**. Nhờ đó cả 24 màn bắt buộc đều có wireframe riêng, không chỉ nằm trong sitemap; chi tiết xem `design/figma-link.txt`.

Còn lại 21 màn (Khách 2, Sinh viên 5, Giảng viên 5, Admin 3, dùng chung 6) — thuộc Mốc 2 (hạn 20/12/2026). Riêng đăng nhập hiện chuyển về trang chủ; điều hướng theo vai trò hoàn thiện khi có dashboard các vai trò.

Chatbot Trợ lý Xanh, 4 trang chặng và trò chơi phân loại rác là khối bổ sung ngoài 24 màn, đã khai báo trong `docs/ai-usage-report.md` và `design/figma-link.txt`.

## 9A. Tiến độ SV1 tại 04/12/2026 (8 màn Khách + Sinh viên)

8 màn của SV1 đã có mã, chạy được và đã kiểm thủ công trên trình duyệt:

| Màn | Tệp | Điểm đã làm |
|---|---|---|
| 01 Trang chủ | `index.html` | Khối `#sinh-vien` giới thiệu 4 màn sinh viên + tài khoản demo; CTA sang màn 02/03; card chặng/nhánh điều hướng cập nhật |
| 02 Bản tin AQI | `pages/visitor-air-quality-news.html` | Bộ lọc khu vực + thời gian + mức AQI (chip `aria-pressed`), phân trang 12 bản tin với nút "Xem thêm", trạng thái Rỗng kèm nút xóa bộ lọc, tooltip ngưỡng (hover + focus) |
| 03 Cẩm nang | `pages/visitor-recycle-guide.html` | Tìm kiếm + chip loại, accordion 20 bước có `aria-expanded`, đếm "x/5 loại đã duyệt", trạng thái Rỗng kèm nút xóa từ khóa |
| 04 Dashboard SV | `pages/student-dashboard.html` | 3 KPI, banner cảnh báo AQI, bảng bài sắp hạn (bọc `.table-scroll`), danh sách bài giảng, nút "Khôi phục dữ liệu mẫu" |
| 05 Bài giảng | `pages/student-lesson-view.html` | Mục lục theo dõi mục đang đọc + ✓ đã đọc (IntersectionObserver, dự phòng quét khi cuộn để chạy cả khi tab nền), quiz nhanh phản hồi đúng/sai + điểm, đánh dấu hoàn thành |
| 06 Cảm biến | `pages/student-sensor-dashboard.html` | Biểu đồ Canvas (dải ngưỡng, tooltip chuột + phím Home/←/→/End), lọc nhanh 24h/72h/tất cả, thêm–sửa số liệu có validation, giữ nguyên bộ lọc sau khi lưu |
| 07 Bài tập | `pages/student-exercise-do.html` | Stepper 3 bước, chặn bước thiếu ký tự, nháp LocalStorage, đủ 5 trạng thái: Nháp / Đang chờ / Đã chấm (điểm + nhận xét + lời giải) / Bị trả lại (nộp lại) / Đã đóng (chỉ xem) |
| 08 Mô phỏng | `pages/student-recycle-sim.html` | Kéo–thả + bấm chọn, phản hồi đúng/sai kèm giải thích, thanh tiến trình, tổng kết điểm – số lượt – độ chính xác |

Thay đổi ở tệp dùng chung: `js/api.js` thêm `getLessons/getLesson/getExercises/getExercise/getSubmissions/getSubmission/submitExercise/getSimSetup` và cơ chế ghi bù ngoại tuyến (`greenlesson-local-rows-v1`, `greenlesson-local-patches-v1`); `js/modules/access.js` chặn màn theo vai trò và gắn `?next=` vào link đăng nhập; `js/login.js` tôn trọng `?next=` (chỉ nhận tên trang trong `pages/`, chặn open redirect); header chung tự xuống dòng ở ≤860px để không tràn ngang trên tablet/điện thoại.

Chưa xong / cần người khác phối hợp:

- [ ] Mở PR `feature/*` → `dev` cho từng cụm màn và lấy ≥1 review ngoài tác giả (quy ước nhóm).
- [ ] Video OBS giải thích luồng màn 06–07.
- [ ] `pages/forgot-password.html`, `profile.html`, `settings.html`, `notifications.html`, `403.html`, `404.html` (SV3).
- [ ] 5 màn giảng viên (SV2) — màn 07/08 cần `teacher-grading.html` chấm bài để demo vòng đầy đủ.
- [ ] `js/guard.js` (SV3) sẽ thay `js/modules/access.js`; các màn chỉ cần giữ nguyên `data-roles`.
- [ ] Màn 06/07 chỉ ghi được vào `db.json` khi chạy `json-server`; không có máy chủ thì dữ liệu nằm ở LocalStorage của máy đang demo.
