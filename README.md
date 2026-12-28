# GreenLesson – Hệ thống hỗ trợ giảng dạy và học tập môn Khoa học môi trường

- **Môn học:** CSE122 – Phát triển ứng dụng web cơ bản
- **Mã đề tài:** BTL-30
- **Nhóm:** 30 – 3 sinh viên
- **Loại sản phẩm:** Web frontend nhiều vai trò (nguyên mẫu), bản tin không khí qua Open-Meteo/CAMS và dữ liệu nghiệp vụ qua JSON Server / LocalStorage
- **Chức năng chính:** Sinh viên học theo bốn chặng, làm bài tập và theo dõi số liệu môi trường. Giảng viên quản lý bài giảng, trạm cảm biến và chấm bài. Quản trị viên quản lý tài khoản, nội dung và cấu hình.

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
- Bản demo: https://caungoc0712.github.io/cse122-greenlesson-team30/ (GitHub Pages, triển khai từ `main`)
- Video OBS giảng giải: https://drive.google.com/drive/folders/1r7ikChUlRl73l3y7j8MtVhgGtJUs3z3o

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
├── pages/               # Các màn hình khách, sinh viên, giảng viên và quản trị viên
├── assets/
│   ├── data/            # db.json, dữ liệu mẫu
│   └── images/          # hình ảnh, icon
├── css/                 # style.css (design system), responsive.css, chatbot.css
├── js/                  # Logic các màn hình, API dữ liệu và Trợ lý Xanh
│   └── modules/         # Bài học, AQI, biểu đồ và phản hồi chat
├── server.py            # máy chủ local cho bản tin chất lượng không khí
├── tests/               # Kiểm thử Python và JavaScript
└── .env.example         # Tuỳ chọn: địa chỉ và cổng của máy chủ cục bộ
```

## Chạy thử

Chạy một trong hai lệnh dưới đây từ thư mục gốc rồi mở [trang chủ](http://127.0.0.1:4173/). Trợ lý Xanh hoạt động ngay ở cả hai cách, không cần đăng ký dịch vụ hoặc cấu hình khóa API.

| Cách chạy | Lệnh | Nguồn bản tin không khí |
|---|---|---|
| Trang tĩnh, tương tự GitHub Pages | `python3 -m http.server 4173 --bind 127.0.0.1` | Trình duyệt truy vấn Open-Meteo trực tiếp |
| Máy chủ cục bộ | `python3 server.py` | Máy chủ lấy và lưu tạm bản tin qua `/api/air-quality` |

Bạn cũng có thể mở `index.html` bằng Live Server trong VS Code. Nếu muốn dùng mock API cho dữ liệu nghiệp vụ, chạy thêm `npx json-server assets/data/db.json --port 3000`. Dùng cùng một địa chỉ và cổng khi thử lại để xem dữ liệu đã lưu trong trình duyệt.

## Trợ lý Xanh

Bấm **Hỏi Trợ lý Xanh** ở góc dưới bên phải trang chủ. Trợ lý nhận diện từ khoá bằng JavaScript và chọn nội dung có sẵn của GreenLesson. Câu hỏi được xử lý trên trình duyệt. Trợ lý không gửi nội dung cuộc trò chuyện đến dịch vụ bên ngoài. Những câu hỏi ngoài phạm vi hỗ trợ sẽ nhận gợi ý để hỏi lại.

| Hỏi thử | Kết quả |
|---|---|
| AQI là gì? | Giải thích chỉ số và sáu mức chất lượng không khí. |
| AQI mới nhất | Đọc bản tin chất lượng không khí của trang chủ, kèm thông tin về nguồn dữ liệu. |
| Xử lý pin cũ thế nào? | Tra cứu hướng dẫn phân loại và xử lý trong cẩm nang tái chế. |
| Cách dùng mô hình? | Hướng dẫn thay đổi các thông số mô phỏng. |

Chọn **Hữu ích** để chấp nhận câu trả lời. Chọn **Chưa đúng** để sửa rồi lưu hoặc **Từ chối**. Mở **Phản hồi trên máy này** để xem số liệu. Lịch sử và phản hồi lưu trong LocalStorage của trình duyệt. Xem [quy trình bảy bước và cách kiểm tra số liệu](docs/ai-usage-report.md#7-trợ-lý-xanh-từ-câu-hỏi-đến-phản-hồi-đã-lưu).

## Bản tin chất lượng không khí

Bản tin chất lượng không khí dùng endpoint `/api/air-quality`, lấy US AQI, PM2.5, PM10 và NO₂ từ mô hình CAMS Global qua Open-Meteo. Hệ thống truy vấn 30 đô thị tham chiếu phân bố trên khắp Việt Nam, xếp US AQI giảm dần và hiển thị 5 thành phố cao nhất trong các đô thị có dữ liệu hợp lệ; các giá trị bằng nhau được xếp theo tên thành phố. Mỗi thành phố trong top 5 có biểu đồ và bảng US AQI gồm 12 giờ trước, giờ hiện tại và 12 giờ dự báo. Đây là phạm vi tham chiếu cố định, không phải bảng xếp hạng tuyệt đối của toàn bộ mọi thành phố Việt Nam. Máy chủ lưu kết quả 15 phút, dùng lại lần tải tốt gần nhất khi upstream gián đoạn; giao diện kiểm tra nguồn mỗi 15 phút. CAMS Global phát hành dự báo mới khoảng 12 giờ/lần; dữ liệu gốc 3 giờ được Open-Meteo nội suy về chu kỳ 1 giờ. Đây là dữ liệu mô hình khu vực có độ phân giải khoảng 45 km, không phải phép đo của trạm mặt đất. Khi chạy bản tĩnh trên GitHub Pages, trình duyệt gọi trực tiếp Open-Meteo và tự chuyển sang dữ liệu lưu/mẫu nếu mất kết nối.

## Kiểm thử

Chạy các lệnh sau từ thư mục gốc, dùng Python 3 và Node.js 18 trở lên.

```sh
python3 -m unittest discover -s tests -v
node --test tests/*.js
node tests/sv1-write.test.mjs
```

## Quy ước làm việc

- Nhánh: `feature/<mã-thẻ>-<tên-ngắn>` → PR vào `dev` (tích hợp) → PR phát hành `dev` → `main` (phát hành).
  Nhánh mặc định trên GitHub là `main` vì GitHub Pages build từ nhánh này; không push thẳng vào `main`.
- Commit theo Conventional Commits: `feat:`, `fix:`, `style:`, `docs:`, `refactor:`.
  Không dùng `update`, `done`, `final`, `fix code`.
- Không viết CSS inline; toàn bộ style nằm trong `css/`.
- Mọi màn hình phải render dữ liệu qua `js/api.js`, không hard-code nội dung trong HTML.
