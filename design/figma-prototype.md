# Dựng Figma Prototype (bấm được) cho GreenLesson

> **Tình trạng 18/12/2026:** luồng prototype **không thuộc phạm vi nộp** của đồ án — nhóm nộp 40 frame tĩnh trên 6 page như `design/figma-link.txt`. Tài liệu này giữ lại làm tham khảo (sơ đồ luồng và bảng nối mô tả đúng điều hướng của web thật) và có thể dùng khi quay video OBS ở Mốc 4; không cần tạo page `07 · Luồng prototype`.

Tài liệu này biến bộ khung SVG (`design/wireframes/`) thành **prototype bấm được như link mẫu**, thay vì chỉ là file design tĩnh. Figma dùng **cùng một file** cho Design và Prototype: sau khi có frame, chỉ cần chuyển sang tab **Prototype** và kéo mũi tên nối các nút. Không có cách nào nạp sẵn interaction từ ngoài vào Figma, nên phần nối tay là bắt buộc — tài liệu này ghi sẵn nối cái gì với cái gì để làm nhanh.

Thứ tự làm: mục 1 (10 phút) → mục 2 (5 phút) → mục 3 (nối theo bảng, 45–70 phút) → mục 4 nếu muốn menu tài khoản bật ra như web thật.

## 1. Chuẩn bị frame (làm một lần)

1. Vào file Figma của nhóm: `https://www.figma.com/design/LC1OOwj3gXjbOKtvvtlL51/GreenLesson-–-Wireframe`.
2. Tạo các page theo `design/figma-link.txt` (nếu chưa có): `01 · Sitemap`, `02 · Desktop nghiệp vụ`, `03 · Desktop bổ trợ`, `04 · Di động`, `05 · Trợ lý Xanh`, `06 · Desktop dùng chung`.
3. Kéo từng tệp SVG vào đúng page. Figma thường nhập SVG thành **group**: bấm chuột phải → **Frame selection** (Ctrl+Alt+G) để bọc thành Frame, đặt kích thước **1440×1024** (mobile 375×812), đổi tên frame **đúng bằng tên tệp** (ví dụ `06-student-sensor-dashboard`) để khớp bảng nối bên dưới.
4. Đặt frame 06 cạnh 06b, frame 17 cạnh 17b trong cùng page để dễ nối.
5. Ở khung hình chính (canvas), bật **Presentation view** với scaling **Fit** để khi bấm Play vừa màn hình.

## 2. Tạo 5 luồng (Flow starting point)

Chọn frame → tab **Prototype** (panel phải) → mục **Flow starting point** → dấu **+**. Đặt tên luồng:

| Luồng | Frame bắt đầu | Tên flow |
|---|---|---|
| Khách | `01-index` | `01 · Khách` |
| Đăng nhập | `17-login` | `02 · Đăng nhập` |
| Sinh viên | `04-student-dashboard` | `03 · Sinh viên` |
| Giảng viên | `09-teacher-dashboard` | `04 · Giảng viên` |
| Quản trị | `14-admin-dashboard` | `05 · Quản trị` |
| Di động | `mobile-01-index` | `06 · Mobile` |

Khung `00-prototype-flow.svg` (page `07 · Luồng prototype`) vẽ sẵn sơ đồ 5 luồng này để đối chiếu khi nối.

## 3. Bảng nối từng nút

Quy ước: **⭐ = bắt buộc để demo trơn**; ○ = nên có nếu còn thời gian. Mọi interaction đều dùng **On click → Navigate to** (trừ chỗ ghi rõ).

### 3.1 Header (dùng cho mọi frame)

| Từ frame | Bấm vào | Đích |
|---|---|---|
| Khách (01, 02, 03, track-*, game-01, shared-01) | Logo `GreenLesson` ⭐ | `01-index` |
| Khách | nav `Bản tin AQI` ⭐ | `02-visitor-air-quality-news` |
| Khách | nav `Cẩm nang tái chế` ⭐ | `03-visitor-recycle-guide` |
| Khách | nav `Trò chơi` ⭐ | `game-01-phan-loai-rac` |
| Khách | nút `Đăng nhập` ⭐ | `17-login` |
| Đã đăng nhập (04–08, 09–13, 14–16, 06b, 20–22) | avatar + tên ○ | overlay menu (mục 4) |
| Đã đăng nhập | nav `Trang chủ` ○ | `01-index` |
| Đã đăng nhập | nav `Lộ trình` ○ | `01-index` |

### 3.2 Sidebar theo vai trò (trong 04–08, 09–13, 14–16, 06b, 20–22)

| Vai trò | Mục sidebar | Đích |
|---|---|---|
| Sinh viên | `Bảng điều` ⭐ | `04-student-dashboard` |
| Sinh viên | `Bài giảng` ⭐ | `05-student-lesson-view` |
| Sinh viên | `Cảm biến` ⭐ | `06-student-sensor-dashboard` |
| Sinh viên | `Bài tập` ⭐ | `07-student-exercise-do` |
| Sinh viên | `Mô phỏng tái chế` ⭐ | `08-student-recycle-sim` |
| Giảng viên | `Bảng điều` ⭐ | `09-teacher-dashboard` |
| Giảng viên | `Bài giảng` ⭐ | `10-teacher-lesson-manage` |
| Giảng viên | `Tạo bài tập` ⭐ | `12-teacher-exercise-build` |
| Giảng viên | `Chấm bài` ⭐ | `13-teacher-grading` |
| Giảng viên | `Trạm cảm biến` ⭐ | `11-teacher-station-manage` |
| Quản trị | `Bảng điều` ⭐ | `14-admin-dashboard` |
| Quản trị | `Tài khoản` ⭐ | `15-admin-user-management` |
| Quản trị | `Duyệt tái chế` ⭐ | `16-admin-recycle-management` |
| Cả ba | `Hồ sơ cá nhân` ○ | `20-profile` |
| Cả ba | `Cài đặt` ○ | `21-settings` |
| Cả ba | `Thông báo` ○ | `22-notifications` |
| Cả ba | `Về trang chủ` ○ | `01-index` |

### 3.3 Khách

| Frame | Bấm vào | Đích | Ưu tiên |
|---|---|---|---|
| `01-index` | nút `Đăng nhập` (hero) | `17-login` | ⭐ |
| `01-index` | nút `Xem bản tin` | `02-visitor-air-quality-news` | ⭐ |
| `01-index` | nút `Cẩm nang tái chế` | `03-visitor-recycle-guide` | ⭐ |
| `01-index` | thẻ chặng 1 / 2 / 3 / 4 | `track-01-khong-khi` / `track-02-nuoc` / `track-03-khi-hau` / `track-04-tai-che` | ⭐ |
| `01-index` | khối `#tro-choi` | `game-01-phan-loai-rac` | ⭐ |
| `01-index` | nút nổi `Hỏi Trợ lý Xanh` | `shared-01-assistant-widget` (Open overlay) | ○ |
| `01-index` | thẻ bản tin | `02-visitor-air-quality-news` | ○ |
| `track-01…04` | `← Lộ trình` | `01-index` | ⭐ |
| `track-01…03` | `Chặng kế tiếp` | chặng sau (`01a→01b→01c→01d`) | ⭐ |
| `track-04` | `Chặng kế tiếp` | `track-01-khong-khi` | ○ |
| `game-01` | `← Về trang chủ` | `01-index` | ⭐ |
| `02`, `03` | nav/logo | như mục 3.1 | ⭐ |

### 3.4 Đăng nhập & tài khoản

| Frame | Bấm vào | Đích | Ưu tiên |
|---|---|---|---|
| `17-login` | thẻ `Sinh viên` | `17b-login-dang-nhap` | ⭐ |
| `17-login` | thẻ `Giảng viên` | `17b-login-dang-nhap` | ⭐ |
| `17-login` | `Đăng ký ngay` | `18-register` | ⭐ |
| `17b` | `Đổi vai trò` | `17-login` | ⭐ |
| `17b` | `Đăng nhập` | `04-student-dashboard` | ⭐ |
| `17b` | `Quên mật khẩu?` | `19-forgot-password` | ⭐ |
| `17b` | `Đăng ký ngay` | `18-register` | ○ |
| `18` | `Đăng nhập` | `17-login` | ⭐ |
| `19` | `← Về đăng nhập` | `17-login` | ⭐ |
| `20`, `21`, `22` | `Đăng xuất` (menu tài khoản) | `17-login` | ○ |
| `23-403` | `Về đúng khu` | `04` (hoặc `09`/`14` theo flow) | ○ |
| `24-404` | `Về trang chủ` | `01-index` | ○ |

**Giới hạn cần biết:** một nút `Đăng nhập` ở 17b chỉ nối được **một** đích. Cách xử lý gọn:
- Nối `17b → 04` (luồng demo chính).
- Muốn chứng minh vai trò khác: dùng flow starting point `09`/`14`, hoặc nhân bản 17b thành `17b-GV`, `17b-QTV` (Ctrl+D) rồi trong từng bản nối nút Đăng nhập tới 09/14. Bản nhân bản chỉ khác đích nối, không cần vẽ lại.

### 3.5 Sinh viên

| Frame | Bấm vào | Đích | Ưu tiên |
|---|---|---|---|
| `04` | sidebar (mục 3.2) | 04/05/06/07/08 | ⭐ |
| `04` | thẻ/banner `Cảm biến` | `06-student-sensor-dashboard` | ○ |
| `04` | danh sách `bài tập` | `07-student-exercise-do` | ○ |
| `04` | danh sách `bài giảng` | `05-student-lesson-view` | ○ |
| `05` | `← Bảng điều khiển` | `04-student-dashboard` | ⭐ |
| `06` | `← Bảng điều khiển` | `04-student-dashboard` | ⭐ |
| `06` | `Cẩm nang tái chế` | `03-visitor-recycle-guide` | ○ |
| `06` | `Ôn lại ngưỡng AQI` | `05-student-lesson-view` | ○ |
| `07` | `← Bảng điều khiển` | `04-student-dashboard` | ⭐ |
| `08` | `← Bảng điều khiển` | `04-student-dashboard` | ⭐ |

### 3.6 Giảng viên

| Frame | Bấm vào | Đích | Ưu tiên |
|---|---|---|---|
| `09` | sidebar (mục 3.2) | 10/12/13/11 | ⭐ |
| `09` | danh sách `bài chờ chấm` | `13-teacher-grading` | ⭐ |
| `10` | `Tạo bài giảng` | `12-teacher-exercise-build` | ○ |
| `11` | `Xem số liệu` (nếu có nút) | `06b-student-sensor-dashboard-gv` | ⭐ |
| `06b` | sidebar, `←` | 09/10/12/13/11 như mục 3.2 | ⭐ |
| `13` | một dòng bài nộp | (giữ nguyên frame, không nối) | ○ |

> Nếu frame 11 chưa có nút "Xem số liệu", mở SVG `11-teacher-station-manage.svg` thêm một dòng chữ/nút trong generator rồi xuất lại — báo mình nếu cần.

### 3.7 Quản trị

| Frame | Bấm vào | Đích | Ưu tiên |
|---|---|---|---|
| `14` | sidebar | 15/16 | ⭐ |
| `14` | KPI/thẻ `Tài khoản` | `15-admin-user-management` | ○ |
| `14` | thẻ `Duyệt tái chế` | `16-admin-recycle-management` | ○ |
| `15`, `16` | sidebar | 14/15/16 | ⭐ |

### 3.8 Mobile

| Frame | Bấm vào | Đích |
|---|---|---|
| `mobile-01-index` | thẻ chặng bất kỳ | `mobile-06-track-page` |
| `mobile-06-track-page` | `← Lộ trình` | `mobile-01-index` |
| `mobile-01-index` | nút trò chơi | `mobile-07-recycle-game` |
| `mobile-07` | `← Về trang chủ` | `mobile-01-index` |

## 4. Menu tài khoản bật ra như web thật (tuỳ chọn, 15 phút)

Web thật bấm avatar thì menu xổ xuống. Prototype muốn giống vậy phải tách menu thành **overlay**:

1. Mở frame `20-profile` (đã vẽ sẵn menu), chọn nhóm menu tài khoản → **Ctrl+C**, click ra canvas trống → **Ctrl+V**.
2. Bọc phần vừa dán thành Frame: chọn → **Ctrl+Alt+G**, đặt tên `overlay-menu-sv`, kích thước khoảng **292×390**.
3. Với frame `04` (và 05–08, 20–22): chọn nút avatar + tên → tab Prototype → **On click → Open overlay** → chọn `overlay-menu-sv`.
4. Ở overlay: **Overlay position = Manual**, kéo cho mép phải trên trùng nút avatar (khoảng cách 12px); bật **Close when clicking outside**.
5. Làm tương tự cho GV/QTV nếu muốn: nhân bản overlay, sửa danh sách mục thành 5 mục của giảng viên / 3 mục của quản trị.
6. Nối từng dòng trong overlay tới frame đích (dùng mục 3.2 và 3.4).

Nếu không làm mục này: để nút avatar **không nối gì**, vẫn demo được 5 luồng chính bình thường.

## 5. Những thứ prototype không làm được (và cách xử lý)

| Hành vi thật trên web | Trong prototype | Cách xử lý |
|---|---|---|
| Validate form (báo lỗi từng ô) | Không tự chạy | Vẽ thêm 1 frame "trạng thái lỗi" bằng cách nhân bản frame (Ctrl+D), sửa vài chữ, nối nút Gửi/Đăng nhập tới frame lỗi (⭐ nên làm cho 17b) |
| Quiz 15 câu, xáo đáp án | Không chạy được | Quay video web thật khi bảo vệ; Figma chỉ thể hiện 2 frame (làm bài / kết quả) |
| Kéo–thả trò chơi, tính điểm | Không chạy được | Như trên; có thể dùng **Change to** giữa 2 frame "đang chơi" / "hết giờ" |
| Biểu đồ tooltip, lọc trạm | Không chạy được | Chỉ nối nút, không mô phỏng hover |
| Chuyển tab Bước 1 ↔ Bước 2 ở trang chặng | Cần 2 frame | Nhân bản frame chặng, ẩn khối lý thuyết, nối 2 nút bằng Navigate (hoặc dựng variant nếu rảnh) |
| Đăng nhập đúng vai trò với 1 nút | Một nút = một đích | Xem mục 3.4 |

## 6. Checklist trước khi nộp

- [ ] Mỗi frame là **Frame** (không phải group), tên = tên tệp, kích thước 1440×1024 (mobile 375×812)
- [ ] Đủ 6 flow starting point, tên flow rõ ràng
- [ ] Bấm Play: đi hết luồng Khách 01 → chặng 4 → trò chơi → về 01 không bị kẹt
- [ ] Bấm Play: 17 → 17b → 04, vào được 5 màn sinh viên qua sidebar và quay lại
- [ ] Mỗi frame đều có ít nhất một đường quay lại (nút ← hoặc logo)
- [ ] Scaling presentation = Fit; bật **Show prototype sidebar** khi quay video để thấy danh sách luồng
- [ ] Copy link prototype dạng `/proto/...` để nhúng báo cáo (khác link `/design/...`)
- [ ] Quay video OBS: mở presentation, bấm lần lượt 5 luồng

## 7. Ước lượng thời gian

| Phần | Thời gian |
|---|---|
| Nhập 41 SVG + bọc frame + đặt tên | 25–35 phút |
| 5 flow + nối ⭐ toàn bộ | 45–60 phút |
| Phần ○ + overlay menu | 30–45 phút |
| Nhân bản frame trạng thái lỗi (17b, chặng) | 15 phút |

Tổng khoảng **2–2,5 giờ** cho một prototype bấm được đủ 5 vai trò — nhanh hơn nhiều so với vẽ lại từ đầu.
