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

Bốn trang chặng học tách từ `index.html` (mỗi chặng một trang riêng, không gộp 4 chặng vào một tệp) và màn trò chơi phân loại rác. Cùng nhóm với chatbot Trợ lý Xanh: không tính vào con số 24 màn của đề tài. Từ Mốc 3, bảng này có thêm màn 8a `pages/student-flashcards.html` (SV1) — bộ thẻ ghi nhớ cho sinh viên, cũng nằm ngoài con số 24.

| # | Tệp | Giao diện | CRUD | Chức năng chính | Tương tác JS | Trạng thái phải phủ | Người |
|---|---|---|---|---|---|---|---|
| 1a | `pages/visitor-track-air-quality.html` | Chặng 1 · Ô nhiễm không khí | R | Lý thuyết AQI/PM2.5 + dải 6 mức, kiểm tra 15 câu | Bước 1/Bước 2 (ẩn lý thuyết khi làm bài), dải AQI bấm được, quiz xáo đáp án, lưu LocalStorage | Chưa làm, Đã làm (Đạt/Cần làm lại) | SV3 |
| 1b | `pages/visitor-track-water.html` | Chặng 2 · Nước và sinh thái | R | COD, DO, phú dưỡng, chuỗi thức ăn + kiểm tra 15 câu | Thanh trượt COD → DO, bước kiểm tra riêng | Chưa làm, Đã làm | SV3 |
| 1c | `pages/visitor-track-climate.html` | Chặng 3 · Biến đổi khí hậu | R | Hiệu ứng nhà kính, khí nhà kính, nước biển dâng + kiểm tra 15 câu | Sơ đồ khí nhà kính, khối số liệu, bước kiểm tra riêng | Chưa làm, Đã làm | SV3 |
| 1d | `pages/visitor-track-recycle.html` | Chặng 4 · Tái chế và giải pháp | R | 3R/5R, vòng đời vật liệu, thời gian phân hủy + kiểm tra 15 câu | Ba thùng phân loại, dải thời gian phân hủy, bước kiểm tra riêng | Chưa làm, Đã làm | SV3 |
| 1e | `pages/visitor-recycle-game.html` | Trò chơi phân loại rác | R (đọc/ghi LocalStorage) | Kéo 30 món rác vào 4 thùng: hữu cơ, tái chế, còn lại, chất thải nguy hại; 60 giây, tính điểm, bảng xếp hạng | Kéo–thả HTML5, bấm chọn rồi bấm thùng, Tab + Enter, điểm chuỗi +2…+10, sai −4 điểm −3 giây, đồng hồ chạy/tạm dừng, lưu top 10 | Chưa chơi, Đang chơi, Hết giờ (đã lưu / chưa vào top 10), bảng rỗng | SV3 |
| 8a | `pages/student-flashcards.html` | Flashcards · bộ thẻ ghi nhớ | R · C/U (tiến độ trên máy) | 73 thẻ lật rút từ 6 dải ngưỡng AQI + 60 câu hỏi của 4 chặng + 7 mục bài giảng đã xuất bản; mặt trước là tên khái niệm, mặt sau là định nghĩa kèm ngưỡng an toàn | Lật thẻ (chuột/Space/Enter), ← → chuyển thẻ, 1/2 đánh dấu, chip lọc 7 bộ, xáo trộn, học lại, danh sách cần ôn lại, thanh tiến độ | Đang tải, Rỗng, Lỗi, Thành công | SV1 |

Trang chủ `index.html` hiển thị 4 thẻ chặng (số thứ tự, mô tả, chip tiến độ, nút "Vào chặng N") và liên kết sang bốn trang trên; đầu mỗi trang chặng có nút quay về `index.html#lo-trinh` và nút sang chặng kế tiếp. Header của trang chặng dùng `js/session.js` (cùng khoá `greenlesson-session` với trang chủ) nên sau khi đăng nhập, nút "Đăng nhập" đổi thành "Chào, <tên>" + "Đăng xuất" ngay trên trang làm bài kiểm tra.

Màn 1e là điểm nhấn tương tác mở từ mục "Trò chơi" trên menu và khối `#tro-choi` ở trang chủ. Trang gồm: bảng thông số (điểm, thời gian, chuỗi, đúng/sai), thanh đồng hồ, khay 4 thẻ rác, 4 thùng, khối phản hồi `aria-live`, bảng điều khiển (bắt đầu / tạm dừng / chơi lại), luật chơi, gợi ý nhanh 4 thùng, khung kết quả và bảng xếp hạng top 10. Điểm, tên người chơi và thời gian lưu trong `greenlesson-recycle-game-board-v1` (LocalStorage của máy đang dùng) — không gửi lên máy chủ nên không so được giữa các thiết bị; danh mục 30 món rác lấy theo cách phân loại phổ biến ở Việt Nam và có ghi chú rằng một số địa phương quy định khác nhau về màu thùng. Màn 08 `student-recycle-sim.html` (SV1, 3 thùng, dữ liệu do giảng viên cấu hình) là màn bắt buộc của đề tài và vẫn giữ nguyên; màn 1e làm cho khách truy cập, nhiều thùng hơn và có bảng xếp hạng, nên hai màn không thay thế nhau.

Màn 8a trả phần "flashcard" mà đề bài Mốc 3 nêu tên nhưng chưa có trong 30 trang ở nhánh `dev`. Nội dung không chép sang tệp mới: nhãn + dải ngưỡng lấy từ `AQI_LEVELS`/`rangeLabel` trong `js/api.js`, mô tả từng mức và 60 câu hỏi của 4 chặng lấy từ `js/modules/tracks.js` (mới expose thêm `window.GreenLessonTrackBank = { BANDS, QUIZ }`), còn bài giảng lấy từ collection `lessons`/`lessonsFull` đã xuất bản trong `js/store.js`. Ngưỡng in ở mặt sau chỉ hiện khi con số thật sự có trong đáp án (ví dụ `101–150`, `trên 200`), thẻ nào không có số thì chỉ hiện định nghĩa. Tiến độ "đã thuộc / cần ôn lại" lưu ở collection `flashcards` theo khoá `fc-<userId>`, tức chỉ nằm trên máy đang dùng. Màn thuộc phạm vi sinh viên nên SV1 chủ trì; thành phần giao diện dùng chung (`.chip`, `.badge`, `.meter`, `.state`, `.btn`, `.section`) lấy từ khối của SV3, phần CSS riêng chỉ định nghĩa khối thẻ lật `.fc-*`.

Wireframe của màn 8a là `design/wireframes/08a-student-flashcards.svg` (sinh bằng `node design/generate-wireframes.mjs`, kéo vào Figma page `03 · Desktop bổ trợ`). Số liệu trên khung lấy từ trang thật đang chạy, không ước lượng: **73 thẻ** — chip lọc hiện `Tất cả (73) · Ngưỡng AQI (6) · Bài giảng (7) · Chặng 1→4 (15 mỗi chặng)`; thẻ đầu bộ là "AQI mức Tốt", mặt sau có định nghĩa, `Ngưỡng an toàn: 0–50`, nhóm rủi ro và nguồn. Bốn trạng thái bắn được bằng URL `pages/student-flashcards.html?state=loading|empty|error|success`. Đo cuộn ngang bằng iframe có bề rộng cố định trên `http://127.0.0.1:8121`: `scrollWidth − clientWidth = 0` ở **375px, 768px và 1080px**; thao tác lật thẻ, đánh dấu Đã thuộc/Cần ôn lại, danh sách ôn lại và chuyển thẻ đều chạy đúng ở 375px.

## 2. Sinh viên (5 màn)

| # | Tệp | Giao diện | CRUD | Chức năng chính | Tương tác JS | Trạng thái phải phủ | Người |
|---|---|---|---|---|---|---|---|
| 4 | `pages/student-dashboard.html` | Dashboard | R | Tiến độ học, điểm mới, cảnh báo ô nhiễm, bài sắp hạn | Render KPI, banner cảnh báo theo ngưỡng AQI, menu bài tập | Đang tải, Rỗng, Lỗi | SV1 |
| 5 | `pages/student-lesson-view.html` | Lesson View | R | Học bài giảng ô nhiễm, sinh thái, biến đổi khí hậu | Mục lục cuộn theo nội dung, đánh dấu hoàn thành, quiz nhanh | Đang tải, Lỗi, Thành công | SV1 |
| 6 | `pages/student-sensor-dashboard.html` | Sensor Dashboard (điểm nhấn) | R (SV) · C/U (GV, QTV) | Thẻ KPI AQI/PM2.5/COD theo trạm, biểu đồ Canvas, bảng số liệu, thêm số liệu đo | Vẽ biểu đồ Canvas + tooltip, lọc trạm/thời gian, form thêm reading + validation | Đang tải, Rỗng (trạm chưa có số liệu), Lỗi, Thành công | SV1 |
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
| Lộ trình 4 chặng, mỗi chặng một trang riêng: lý thuyết tương tác + 15 câu kiểm tra | `pages/visitor-track-air-quality.html` · `visitor-track-water.html` · `visitor-track-climate.html` · `visitor-track-recycle.html` | Module `js/modules/tracks.js` — cùng một module chạy trên trang chủ (thẻ + chip tiến độ) và trên trang chặng (nút Bước 1/Bước 2, dải AQI 6 mức, thanh trượt COD→DO, quiz 60 câu có lời giải); làm bài ở bước riêng nên lý thuyết bị ẩn, đáp án xáo trộn, tiến độ lưu LocalStorage, trang chủ hiển thị lại kết quả |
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

Về thiết kế: bộ nguồn SVG có **41 frame** (`design/wireframes/`, thêm 2 khung trạng thái ngày 05/12: `06b` cho giảng viên/quản trị nhập số liệu và `17b` cho bước 2 đăng nhập, cùng `00-prototype-flow` là sơ đồ luồng prototype). Đã nhập 30 frame vào file Figma hôm 02/12, chia 5 page — `01 · Sitemap` (1), `02 · Desktop nghiệp vụ` (16 màn 01–16), `03 · Desktop bổ trợ` (4 trang chặng + trò chơi), `04 · Di động` (6 frame 375px), `05 · Trợ lý Xanh` (2 frame chatbot). Tám frame màn dùng chung 17–24 (`17-login` … `24-404`) thêm hôm 04/12, **còn chờ nhập vào page `06 · Desktop dùng chung`**; màn 06 và 17 vẽ lại ngày 05/12 nên cần thay frame cũ, còn `06b`/`17b` là tệp mới cần thêm vào. Nhờ đó cả 24 màn bắt buộc đều có wireframe riêng, không chỉ nằm trong sitemap; chi tiết xem `design/figma-link.txt`.

Còn lại 21 màn (Khách 2, Sinh viên 5, Giảng viên 5, Admin 3, dùng chung 6) — thuộc Mốc 2 (hạn 20/12/2026). Riêng đăng nhập hiện chuyển về trang chủ; điều hướng theo vai trò hoàn thiện khi có dashboard các vai trò.

Chatbot Trợ lý Xanh, 4 trang chặng và trò chơi phân loại rác là khối bổ sung ngoài 24 màn, đã khai báo trong `docs/ai-usage-report.md` và `design/figma-link.txt`.

## 10. Cập nhật 28/12/2026 — màn 8a Thẻ ghi nhớ

Mã màn 8a đã nằm ở `main` (PR #34 merge ngày 28/12) gồm 8 tệp: `pages/student-flashcards.html`, `js/flashcards.js`, khối `.fc-*` trong `css/sv1.css`, mục menu "Thẻ ghi nhớ" trong `js/shell.js`, `window.GreenLessonTrackBank` trong `js/modules/tracks.js`, links nhanh trong `js/demo-hub.js` + `pages/student-dashboard.html` và bảng kiểm kê này. **Nhánh `dev` chưa có** vì PR #34 lỡ lấy base `main`; phần còn lại của mục "Định nghĩa hoàn thành" với màn 8a:

- [x] HTML ngữ nghĩa trong `pages/` · [x] CSS trong `css/` (không inline) · [x] Tương tác JavaScript · [x] Bốn trạng thái Rỗng/Đang tải/Lỗi/Thành công · [x] Tiếp cận cơ bản (aria-live, aria-pressed, `tabindex` trên thẻ, phím tắt, skip-link) · [x] Bảng kiểm kê cập nhật
- [x] Wireframe desktop `design/wireframes/08a-student-flashcards.svg` — chưa nhập thành frame Figma (page `03 · Desktop bổ trợ`)
- [ ] Merge vào `dev` (PR đồng bộ `main → dev`)
- [ ] Video OBS giảng giải — video 09 của SV1, kịch bản ở `moc4-kich-ban-quay-10-video-SV1.md` (khai báo ngoài repo, nộp theo nhóm)
