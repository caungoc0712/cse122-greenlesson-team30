# Khai báo sử dụng AI – GreenLesson (BTL-30, CSE122)

> Hoàn thiện đầy đủ ở Mốc 4. Mỗi thành viên ghi phần mình đã dùng AI.

## 1. Công cụ AI đã dùng

| Thành viên | Công cụ | Dùng cho việc gì |
|---|---|---|
| [SV1] | [ChatGPT / Claude / Gemini / Copilot...] | [mô tả ngắn] |
| [SV2] | | |
| SV3 – Phạm Hải Đăng | Qoder (trợ lý lập trình AI) | Dựng khung design system CSS, form đăng nhập/đăng ký kèm kiểm tra hợp lệ, widget trợ lý hỏi đáp theo bộ quy tắc |

## 2. Prompt chính (dán nguyên văn)

```text
[dán 3–5 prompt quan trọng nhất]
```

## 3. Phần do AI sinh và phần nhóm tự sửa

| Hạng mục | AI sinh | Nhóm sửa gì | Cách kiểm chứng |
|---|---|---|---|
| [ví dụ: hàm vẽ biểu đồ Canvas] | [mô tả] | [mô tả] | [chạy thử, so sánh số liệu] |
| Form đăng nhập / đăng ký (SV3) | Khung HTML + CSS + hàm kiểm tra hợp lệ | Gộp vào design system chung, bỏ phần ghi chú AI tự thêm, chạy lại các trường hợp lỗi | Bấm thử từng trường hợp sai trên trình duyệt, kiểm tra email trùng và độ mạnh mật khẩu |
| Widget trợ lý hỏi đáp (SV3) | Khung giao diện và danh sách câu trả lời mẫu | Viết lại bộ nhận diện câu hỏi, nối dữ liệu trạm thật qua `api.js` | Hỏi thử từng nhóm câu, đối chiếu số AQI với mục Bản tin ô nhiễm |

## 4. Lỗi gặp phải khi dùng AI

- [liệt kê]

## 5. Điều nhóm học được

- [liệt kê]

## 6. Tính năng mock so với thật

- Mock: toàn bộ dữ liệu (db.json / LocalStorage), đăng nhập giả lập.
- Thật: giao diện, logic JavaScript, biểu đồ Canvas, kiểm tra hợp lệ.
- Trợ lý hỏi đáp ở trang chủ (SV3): trả lời theo bộ quy tắc JavaScript và dữ liệu trạm lấy qua `api.js`, không gọi dịch vụ AI bên ngoài.
