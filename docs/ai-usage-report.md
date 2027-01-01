# Khai báo sử dụng AI – GreenLesson (BTL-30, CSE122)

> Hoàn thiện đầy đủ ở Mốc 4. Mỗi thành viên ghi phần mình đã dùng AI.

> **Trợ lý Xanh:** SV3 xây dựng mẫu hỏi đáp theo quy tắc ban đầu. SV2 phụ trách phiên bản tích hợp trên trang chủ. Công cụ AI trong báo cáo hỗ trợ nhóm lập trình. Trợ lý trên website xử lý câu hỏi bằng JavaScript và dữ liệu GreenLesson.

## 1. Công cụ AI đã dùng

| Thành viên | Công cụ | Dùng cho việc gì |
|---|---|---|
| SV1 – Nguyễn Tuấn Việt | Qoder (trợ lý lập trình AI) | Gợi ý bố cục wireframe 3 màn khách + 5 màn sinh viên và rà lại bảng trạng thái/thao tác JS cho 8 màn |
| SV2 – Nguyễn Văn Anh Tuấn | Qoder (trợ lý lập trình AI) | Gợi ý schema `db.json` cho 7 bảng dữ liệu và mô tả luồng dữ liệu của 5 màn giảng viên |
| SV2 – Nguyễn Văn Anh Tuấn | Qoder (trợ lý lập trình AI) | Giao diện Trợ lý Xanh và bộ trả lời theo chủ đề môi trường. |
| SV2 | OpenAI Codex | Hỗ trợ lập trình luồng phản hồi Trợ lý Xanh, viết kiểm thử và đối chiếu số liệu báo cáo trên trình duyệt. |
| SV3 – Phạm Hải Đăng | Qoder (trợ lý lập trình AI) | Dựng khung design system CSS, form đăng nhập/đăng ký kèm kiểm tra hợp lệ, sitemap + bộ wireframe SVG; thử nghiệm widget trợ lý quy tắc (đã gỡ khi nhóm chọn chatbot của SV2) |
| SV3 – Phạm Hải Đăng | Qoder (trợ lý lập trình AI) | Trò chơi phân loại rác: `pages/visitor-recycle-game.html` + `js/recycle-game.js` (kéo–thả 4 thùng, tính điểm, đồng hồ, bảng xếp hạng LocalStorage) và hai khung wireframe tương ứng |
| SV3 – Phạm Hải Đăng | Antigravity (Google Deepmind AI) | Nối MockAPI.io vào `js/store.js` và `js/api.js` cho tài khoản thật, thêm link Quên mật khẩu trên `login.html`, cập nhật `README.md`, chuẩn bị kịch bản quay video Mốc 4 và rà soát đồng bộ GitHub |

## 2. Prompt chính

| Thành viên | Prompt chính (rút gọn) |
|---|---|
| SV1 | "Dựng khung wireframe low-fi cho 8 màn khách và sinh viên theo bảng kiểm kê, ghi chú trạng thái Rỗng / Đang tải / Lỗi" · "Liệt kê thao tác JavaScript cho từng màn theo yêu cầu đề" |
| SV2 | "Phác schema db.json cho users, lessons, sensors, readings, recycleTips, exercises, submissions" · "Mô tả luồng dữ liệu của 5 màn giảng viên" |
| SV2 | "Thêm Hữu ích và Chưa đúng dưới mỗi câu trả lời, cho sửa nội dung trước khi lưu, ghi phản hồi để thống kê." |
| SV3 | "Viết script Node sinh sitemap và 16 wireframe SVG low-fi 1440×1024" · "Dựng design system CSS với token xanh lá, responsive" · "Viết widget trợ lý hỏi đáp theo bộ quy tắc, chuẩn hoá dấu tiếng Việt" (widget này sau đó được gỡ) · "Mở rộng lộ trình 4 chặng: mỗi chặng 15 câu trắc nghiệm, tách bước lý thuyết và bước kiểm tra" · "Thêm mục trò chơi vào web: kéo rác vào đúng 4 thùng hữu cơ / tái chế / còn lại / nguy hại, có tính điểm, thời gian và bảng xếp hạng" |

> Cột prompt ở trên ghi bản rút gọn của từng lượt hỏi chính. Lịch sử phiên làm việc đầy đủ của từng thành viên được bổ sung khi hoàn thiện báo cáo ở Mốc 4.

## 3. Phần do AI sinh và phần nhóm tự sửa

| Hạng mục | AI sinh | Nhóm sửa gì | Cách kiểm chứng |
|---|---|---|---|
| Wireframe 8 màn khách/sinh viên (SV1) | Khung bố cục và danh sách trạng thái gợi ý | SV1 chọn lại theo yêu cầu đề, thống nhất tên tệp với `screen-list.md`, bỏ khối không cần | Đối chiếu từng frame với bảng kiểm kê màn hình |
| Schema `db.json` và tầng dữ liệu (SV2) | Phác 7 bảng và hàm phân hạng AQI | SV2 đổi tên trường cho khớp màn giảng viên, thêm trạng thái duyệt | Chạy json-server, gọi thử `getNews`/`getTips`, so số liệu với màn hình |
| Form đăng nhập / đăng ký (SV3) | Khung HTML + CSS + hàm kiểm tra hợp lệ | Gộp vào design system chung, bỏ phần ghi chú AI tự thêm, chạy lại các trường hợp lỗi | Bấm thử từng trường hợp sai trên trình duyệt, kiểm tra email trùng và độ mạnh mật khẩu |
| Trợ lý Xanh (SV2) | Khung chat, câu trả lời theo chủ đề và nút phản hồi | Dùng chung một bộ quy tắc trên bản tĩnh và bản local, phân biệt nội dung GreenLesson với bản tin CAMS. | Thử ba lựa chọn ở mục 7, kiểm tra lịch sử sau khi tải lại trang. |
| Widget thử nghiệm (SV3) | Giao diện và bộ câu trả lời mẫu | Nhóm gỡ widget riêng sau khi tích hợp Trợ lý Xanh. | Kiểm tra chỉ có một khung chat trên trang chủ. |
| Lộ trình 4 chặng: lý thuyết tương tác + 60 câu hỏi kiểm tra (SV3) | Khối thẻ 4 chặng ở trang chủ, bốn trang chặng riêng (`pages/visitor-track-*.html`), dải AQI 5 mức, thanh trượt COD→DO, bộ 60 câu trắc nghiệm kèm lời giải và chấm điểm | SV3 rà lại từng câu hỏi và đáp án đối chiếu tài liệu học tập, thống nhất ngưỡng đạt 10/15, tách riêng bước làm bài để lý thuyết không hiển thị cạnh câu hỏi, đổi thứ tự đáp án để không đoán theo vị trí, tách mỗi chặng ra một trang riêng theo yêu cầu của nhóm | Bấm thử cả 4 trang chặng trên trình duyệt, kiểm tra điểm và lời giải hiển thị đúng, xác nhận trang chủ đọc lại được tiến độ, thử trên màn hình hẹp và xem bảng điều khiển trình duyệt không báo lỗi |
| Trò chơi phân loại rác (SV3) | Trang `pages/visitor-recycle-game.html`, module `js/recycle-game.js` (30 món rác kèm lý do, kéo–thả + bấm chọn + Tab/Enter, điểm chuỗi, trừ điểm và trừ giây khi sai, đồng hồ 60 giây, bảng xếp hạng top 10), CSS + responsive, khối giới thiệu ở trang chủ | SV3 đối chiếu từng món rác với tài liệu về thùng đúng, chặn phần thưởng chuỗi ở +10 để điểm không phồng, viết lại mô-đun `js/session.js` để trang con đọc được trạng thái đăng nhập mà không chèn HTML bằng chuỗi (tên người dùng là dữ liệu tự nhập) | Chơi hết một vòng trên trình duyệt: kéo thả, bấm chọn, trả lời sai (−4 điểm, −3 giây), để hết giờ, lưu điểm, tải lại trang xem bảng xếp hạng còn không, xoá bảng, thử ở bề rộng 525px và xem console |

## 4. Lỗi gặp phải khi dùng AI

- Khi thay đổi bộ trả lời, các phản hồi lịch sử có thể mang mã nguồn cũ. Ứng dụng giữ đánh giá và xếp các nguồn không nhận diện được vào “Chưa rõ”.
- AI tự thêm chú thích và thay đổi giao diện widget ngoài yêu cầu; nhóm đã bỏ phần restyle, chỉ giữ nguyên thiết kế đã thống nhất.
- AI sửa link header/footer cho trang con theo cách phá vỡ quy ước đường dẫn thư mục; nhóm revert commit và giữ nguyên quy ước ban đầu.
- Khi nhập SVG vào Figma, chữ và layer bị lệch so với bản xem trên trình duyệt; nhóm chỉnh lại font (Arial) và thứ tự layer.
- Bản trò chơi AI viết ra vẫn còn ba lỗi chỉ lộ khi chạy thử: hiệu ứng rung khi trả lời sai bị mất vì khay rác được vẽ lại ngay sau đó, ô nhập tên trên bảng xếp hạng không lấy được thông tin đăng nhập (mô-đun chưa gán ra `window`), và ô "Chuỗi" hiển thị "×7" dễ hiểu nhầm thành hệ số nhân điểm nên đổi thành số món liên tiếp.

## 5. Điều nhóm học được

- Phải kiểm chứng kết quả AI bằng dữ liệu thật (`db.json`, số liệu trạm) thay vì tin ngay.
- Giữ thay đổi của AI đúng phạm vi được yêu cầu, không tự đổi phần đã thống nhất.
- Luôn thử trên bản deploy tĩnh (GitHub Pages) vì hành vi khác môi trường Live Server.
- Giao một hạng mục cho một người không có nghĩa là chốt luôn cách làm: cả nhóm nên xem thử các phương án của nhau, chọn bản tốt hơn và ghi lại lý do đổi.

## 6. Tính năng mock so với thật

- Mock: toàn bộ dữ liệu (db.json / LocalStorage), đăng nhập giả lập.
- Thật: giao diện, logic JavaScript, biểu đồ Canvas, kiểm tra hợp lệ.
- Trợ lý Xanh (SV2): JavaScript phân tích câu hỏi trên trình duyệt, tra cẩm nang tái chế và đọc bản tin CAMS qua Open-Meteo. Các câu hỏi kiến thức dùng nội dung đã biên soạn.
- Trò chơi phân loại rác (SV3): logic kéo–thả, điểm, đồng hồ và bảng xếp hạng chạy thật trong trình duyệt; điểm chỉ lưu LocalStorage của máy đang dùng nên không so được giữa các thiết bị, danh mục 30 món rác là nội dung biên soạn phục vụ giảng dạy theo cách phân loại phổ biến ở Việt Nam.

## 7. Trợ lý Xanh: từ câu hỏi đến phản hồi đã lưu

| Bước | Thao tác và kết quả có thể kiểm tra |
|---|---|
| 1. Nhập liệu | Gõ câu hỏi hoặc chọn gợi ý trong khung chat trên trang chủ. |
| 2. Kiểm tra hợp lệ | Bỏ khoảng trắng đầu cuối, bỏ qua câu hỏi trống, giới hạn 300 ký tự và chặn gửi lặp khi đang xử lý. |
| 3. Xử lý | `js/chatbot.js` chuẩn hóa tiếng Việt và đối chiếu từ khóa với các chủ đề hỗ trợ. Câu hỏi về số liệu dùng bản tin của trang chủ. |
| 4. Trả kết quả | Hiện câu trả lời bên dưới câu hỏi, kèm liên kết đến bài học hoặc bản tin nếu có. |
| 5. Giải thích | Khung chat cho biết nguồn trả lời. Ví dụ, bản tin AQI nêu thời điểm, phạm vi đô thị và phân biệt ước tính của mô hình với số đo tại trạm. |
| 6. Chấp nhận, sửa hoặc từ chối | **Hữu ích** chấp nhận câu trả lời. **Chưa đúng** mở bản gốc để sửa. Chọn **Lưu bản sửa** sau khi thay đổi nội dung, hoặc **Từ chối** để bỏ qua câu trả lời. **Hủy** đóng bản nháp và giữ đánh giá cũ. |
| 7. Lưu và kiểm tra | Xem xác nhận ngay dưới câu trả lời, mở **Phản hồi trên máy này** để kiểm tra số lượt theo nguồn. **Đổi đánh giá** cập nhật cùng bản ghi. |

### Số liệu kiểm thử có thể tái hiện

Trong một phiên Chromium với kho phản hồi trống, bộ kiểm thử tự động gửi ba câu hỏi tới bản tĩnh. Số liệu dưới đây đọc từ bộ đếm sau khi tải lại trang.

| Nguồn trả lời | Hữu ích | Đã sửa | Từ chối | Tổng |
|---|---:|---:|---:|---:|
| GreenLesson cục bộ | 1 | 1 | 1 | 3 |

1. Hỏi “AQI là gì?” rồi chọn **Hữu ích**.
2. Hỏi lại cùng câu, chọn **Chưa đúng**, thử lưu khi chưa thay đổi, để trống rồi hủy. Sửa và lưu, sau đó chọn **Đổi đánh giá** để cập nhật bản sửa một lần nữa. Bộ đếm vẫn tính một lượt cho câu trả lời thứ hai.
3. Hỏi “COD là gì?”, chọn **Chưa đúng → Từ chối**. Tải lại trang, mở bảng phản hồi và đối chiếu từng cột.

Các lượt trên đến từ kiểm thử tự động trong Chromium, không phải khảo sát sinh viên. Khi mất kết nối, câu hỏi kiến thức vẫn dùng nội dung GreenLesson. Câu hỏi thời sự phụ thuộc vào bản tin có sẵn.

### Cách lấy số liệu cho buổi review

Sau lần đánh giá đầu tiên, mở **Phản hồi trên máy này** ở cuối khung chat. Dùng cùng trình duyệt và địa chỉ trang trong suốt buổi thử. Ghi lại tổng và từng cột trước, sau khi thử. Một lượt là một câu trả lời đã được đánh giá, kể cả khi hai câu hỏi giống nhau. Đánh giá lại có thể chuyển cột mà không tăng tổng. Các câu chưa đánh giá, lời chào, bản nháp, thao tác hủy và lần ghi thất bại không được tính. Dữ liệu trên GitHub Pages và `localhost` thuộc hai kho riêng. Bảng này không tự tổng hợp phản hồi của cả lớp.

`js/modules/chat-feedback.js` ghi vào LocalStorage với khoá `greenlesson-chat-feedback-v1`. Mỗi bản ghi gồm `answerId`, `source`, `decision` (`accepted`, `edited`, `rejected`), `originalAnswer`, `correction` và `savedAt` (ISO UTC). Nguồn `live` là số liệu CAMS, `local` là nội dung GreenLesson và `unknown` là nguồn cũ chưa xác định. Bản sửa hiển thị riêng, giữ nguyên câu trả lời gốc.

Tạo cuộc trò chuyện mới vẫn giữ các lượt đã lưu. Để xoá cả lịch sử và phản hồi trên trình duyệt, vào **Cài đặt → Xoá toàn bộ dữ liệu demo**. Thao tác này cũng xoá những dữ liệu demo khác được liệt kê tại đó.
