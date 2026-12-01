# Khai báo sử dụng AI – GreenLesson (BTL-30, CSE122)

> Hoàn thiện đầy đủ ở Mốc 4. Mỗi thành viên ghi phần mình đã dùng AI.

## 1. Công cụ AI đã dùng

| Thành viên | Công cụ | Dùng cho việc gì |
|---|---|---|
| SV1 – Nguyễn Tuấn Việt | Qoder (trợ lý lập trình AI) | Gợi ý bố cục wireframe 3 màn khách + 5 màn sinh viên và rà lại bảng trạng thái/thao tác JS cho 8 màn |
| SV2 – Nguyễn Văn Anh Tuấn | Qoder (trợ lý lập trình AI) | Gợi ý schema `db.json` cho 7 bảng dữ liệu và mô tả luồng dữ liệu của 5 màn giảng viên |
| SV2 – Nguyễn Văn Anh Tuấn | Qoder (trợ lý lập trình AI) | Chatbot Trợ lý Xanh: giao diện `chatbot.js`/`chatbot.css`, máy chủ Gemini `server.py`, bộ trả lời dự phòng (bản nháp — SV2 rà lại trước Mốc 4) |
| SV3 – Phạm Hải Đăng | Qoder (trợ lý lập trình AI) | Dựng khung design system CSS, form đăng nhập/đăng ký kèm kiểm tra hợp lệ, widget trợ lý hỏi đáp theo bộ quy tắc |

## 2. Prompt chính

| Thành viên | Prompt chính (rút gọn) |
|---|---|
| SV1 | "Dựng khung wireframe low-fi cho 8 màn khách và sinh viên theo bảng kiểm kê, ghi chú trạng thái Rỗng / Đang tải / Lỗi" · "Liệt kê thao tác JavaScript cho từng màn theo yêu cầu đề" |
| SV2 | "Phác schema db.json cho users, lessons, sensors, readings, recycleTips, exercises, submissions" · "Mô tả luồng dữ liệu của 5 màn giảng viên" |
| SV3 | "Viết script Node sinh sitemap và 16 wireframe SVG low-fi 1440×1024" · "Dựng design system CSS với token xanh lá, responsive" · "Viết widget trợ lý hỏi đáp theo bộ quy tắc, chuẩn hoá dấu tiếng Việt" |

> Prompt của SV1 và SV2 do SV3 ghi lại từ phiên làm việc chung; hai bạn rà lại và thay bằng prompt gốc trước Mốc 4.

## 3. Phần do AI sinh và phần nhóm tự sửa

| Hạng mục | AI sinh | Nhóm sửa gì | Cách kiểm chứng |
|---|---|---|---|
| Wireframe 8 màn khách/sinh viên (SV1) | Khung bố cục và danh sách trạng thái gợi ý | SV1 chọn lại theo yêu cầu đề, thống nhất tên tệp với `screen-list.md`, bỏ khối không cần | Đối chiếu từng frame với bảng kiểm kê màn hình |
| Schema `db.json` và tầng dữ liệu (SV2) | Phác 7 bảng và hàm phân hạng AQI | SV2 đổi tên trường cho khớp màn giảng viên, thêm trạng thái duyệt | Chạy json-server, gọi thử `getNews`/`getTips`, so số liệu với màn hình |
| Form đăng nhập / đăng ký (SV3) | Khung HTML + CSS + hàm kiểm tra hợp lệ | Gộp vào design system chung, bỏ phần ghi chú AI tự thêm, chạy lại các trường hợp lỗi | Bấm thử từng trường hợp sai trên trình duyệt, kiểm tra email trùng và độ mạnh mật khẩu |
| Widget trợ lý hỏi đáp (SV3) | Khung giao diện và danh sách câu trả lời mẫu | Viết lại bộ nhận diện câu hỏi, nối dữ liệu trạm thật qua `api.js` | Hỏi thử từng nhóm câu, đối chiếu số AQI với mục Bản tin ô nhiễm |

## 4. Lỗi gặp phải khi dùng AI

- AI tự thêm chú thích và thay đổi giao diện widget ngoài yêu cầu; nhóm đã bỏ phần restyle, chỉ giữ nguyên thiết kế đã thống nhất.
- AI sửa link header/footer cho trang con theo cách phá vỡ quy ước đường dẫn thư mục; nhóm revert commit và giữ nguyên quy ước ban đầu.
- Khi nhập SVG vào Figma, chữ và layer bị lệch so với bản xem trên trình duyệt; nhóm chỉnh lại font (Arial) và thứ tự layer.

## 5. Điều nhóm học được

- Phải kiểm chứng kết quả AI bằng dữ liệu thật (`db.json`, số liệu trạm) thay vì tin ngay.
- Giữ thay đổi của AI đúng phạm vi được yêu cầu, không tự đổi phần đã thống nhất.
- Luôn thử trên bản deploy tĩnh (GitHub Pages) vì hành vi khác môi trường Live Server.

## 6. Tính năng mock so với thật

- Mock: toàn bộ dữ liệu (db.json / LocalStorage), đăng nhập giả lập.
- Thật: giao diện, logic JavaScript, biểu đồ Canvas, kiểm tra hợp lệ.
- Trợ lý hỏi đáp ở trang chủ (SV3): trả lời theo bộ quy tắc JavaScript và dữ liệu trạm lấy qua `api.js`, không gọi dịch vụ AI bên ngoài.
- Chatbot Trợ lý Xanh (SV2): gọi Gemini qua `server.py` khi chạy local có `GEMINI_API_KEY`; trên bản deploy tĩnh (GitHub Pages) tự chuyển sang bộ trả lời cục bộ, không có khóa bí mật trong mã trình duyệt.
