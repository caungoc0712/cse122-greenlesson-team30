# Bảng đối chiếu Mốc 1 – GreenLesson (BTL-30, nhóm 30)

Hạn LMS: **06/12/2026**. Quy ước nhóm: hoàn thành nội bộ sớm 1 ngày → chốt **05/12/2026**.
Tài liệu này liệt kê từng deliverable của Mốc 1 kèm bằng chứng để cả nhóm đối chiếu trước khi bấm nộp, và ghi rõ phần còn thiếu thuộc về ai.

## 1. Deliverable theo đề tài

| # | Hạng mục Mốc 1 | Trạng thái | Bằng chứng |
|---|---|---|---|
| 1 | Chốt đề tài, phạm vi, mục tiêu | Xong | `docs/project-proposal.md` (mục tiêu, phạm vi 24 màn, 4 tính năng trực quan hóa, 7 entity `db.json`, kế hoạch 4 mốc, tiêu chí thành công) |
| 2 | Kho mã nguồn GitHub có nhánh `main` / `dev` | Xong | `https://github.com/caungoc0712/cse122-greenlesson-team30`, nhánh mặc định `main` (Pages build từ đây), `dev` là nhánh tích hợp |
| 3 | Tài liệu phân công | Xong | `docs/team-assignment.md` (vai trò, màn phụ trách, trách nhiệm chéo, quy ước Git/commit, nhịp họp, định nghĩa hoàn thành mỗi màn) |
| 4 | Bảng kiểm kê màn hình (bảng công việc) | Xong | `docs/screen-list.md` — 24 màn bắt buộc + màn bổ trợ 1a–1e, cột CRUD / tương tác JS / trạng thái phải phủ / người phụ trách; mục 6 đối chiếu phủ trạng thái, mục 7 ánh xạ tính năng trực quan hóa |
| 5 | Thiết kế Figma | **Còn treo** | File: `design/figma-link.txt`. Đã nhập 30 frame / 5 page. **8 frame màn dùng chung 17–24 chưa nhập page `06 · Desktop dùng chung`** → nằm ở PR #8 |
| 6 | Mã chạy được đầu kỳ | Xong | Trên `dev`: `index.html`, `pages/login.html`, `pages/register.html`, `pages/visitor-track-air-quality.html`, `visitor-track-water.html`, `visitor-track-climate.html`, `visitor-track-recycle.html`, `pages/visitor-recycle-game.html` + chatbot Trợ lý Xanh |
| 7 | Quy trình Git: nhánh, PR, review | Xong | PR #3, #4, #5 merge vào `dev`; PR #7 merge 04/12; PR #8 (thiết kế) và #9 (8 màn SV1) đang chờ review |
| 8 | Khai báo sử dụng AI | Xong phần đầu kỳ | `docs/ai-usage-report.md` — công cụ, prompt chính, phần AI sinh vs nhóm sửa, lỗi gặp phải; bản đầy đủ hoàn thiện ở Mốc 4 |

## 2. Việc còn lại của Mốc 1 và người xử lý

| Việc | Người | Ghi chú |
|---|---|---|
| Sửa 10 dòng chữ tràn mép phải trong `17-login`, `18-register`, `19-forgot-password`, `23-403` (và 1 dòng sát ngưỡng ở `24-404`), rồi chạy lại `node design/generate-wireframes.mjs` | SV3 | Liệt kê cụ thể theo tọa độ `x/y` ở comment review PR #8 |
| Nhập 8 frame 17–24 vào Figma page `06 · Desktop dùng chung`; nhập lại frame `00-sitemap` (đã đổi 1 dòng) | SV3 | Kéo thả một lượt 8 tệp trong `design/wireframes/` |
| Merge PR #8 vào `dev` sau khi sửa | SV1 hoặc SV2 | Cần ≥1 reviewer ngoài tác giả; SV1 đã review ngày 04/12 |
| Cập nhật thẻ công việc trên LMS: Todo → Done, kèm link repo và link các PR đã merge | SV1 (bạn Việt) | Qoder không truy cập được LMS |
| Chốt lại với nhóm: video OBS tính ở Mốc 1 hay Mốc 4 | Cả nhóm | `docs/project-proposal.md` mục 11 xếp video ở Mốc 4, còn `docs/team-assignment.md` mục 6 đưa video vào định nghĩa hoàn thành mỗi màn → hai tài liệu đang khác nhau |

## 3. Hai điểm cần thống nhất trong nhóm (phát hiện khi rà)

1. **`main` đang đi trước `dev`.** Ngày 04/12, PR #10 (trùng nội dung PR #9, base `main`, thân trống) đã được merge vào `main` ở commit `a65a112`, nên bản GitHub Pages đã có 8 màn SV1 trong khi `dev` chưa có. Điều này trái quy ước đang ghi ở `docs/team-assignment.md` mục 4: "Không commit trực tiếp vào `main`; chỉ merge vào `main` ở Mốc 4". Hướng xử lý: hoàn tác `main` về `0794e60` (nút **Revert** trên PR #10), còn 8 màn vẫn nằm trên nhánh `feature/sv1-student-screens` và PR #9 để review vào `dev` đúng luồng.
2. **PR #1 và #2 đóng mà chưa merge.** Hai PR "khung màn hình" của SV1/SV2 closed với `merged = false`. Đây không phải thiếu sót (khung đã được làm lại bản hoàn chỉnh), nhưng nếu giảng viên hỏi về lịch sử PR thì nhóm cần giải thích được.

## 4. Cách tự kiểm tra trước khi bấm nộp Mốc 1

```bash
git fetch origin
git ls-tree -r --name-only origin/dev -- design/wireframes | wc -l   # 38 (sau khi merge PR #8) hoặc 30
git ls-tree -r --name-only origin/dev -- pages                        # 8 trang đã có mã
git log --oneline -8 origin/dev                                       # các merge PR #3, #4, #5, #7
```

Mở thử trên trình duyệt (Live Server hoặc GitHub Pages): trang chủ hiển thị 4 thẻ chặng, trang chặng làm được 15 câu, trò chơi phân loại rác chơi hết một vòng, đăng nhập/đăng ký chạy và điều hướng đúng.

## 5. Kết luận

Mốc 1 **đã đủ điều kiện nộp về tài liệu và repo**. Phần duy trì còn treo thuộc thiết kế: 8 frame màn dùng chung (PR #8) chưa sửa lỗi tràn chữ và chưa nhập Figma — do SV3 xử lý, SV1/SV2 review. Sau khi chốt Mốc 1, công việc Mốc 2 (hạn 20/12, ≥70% số màn) tiếp tục ở PR #9 và các màn của SV2/SV3.
