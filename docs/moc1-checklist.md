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
| 5 | Thiết kế Figma | **Còn treo** | File: `design/figma-link.txt`. Bộ nguồn SVG đã đủ **38 tệp** trên `dev` (PR #8 merge 04/12, commit `6766248`): sitemap (1) + 16 màn nghiệp vụ + 4 trang chặng + trò chơi + trợ lý + 7 mobile + 8 màn dùng chung 17–24. **8 frame 17–24 chưa nhập Figma page `06 · Desktop dùng chung`**, và 10 dòng chữ trong 5 frame đó tràn mép phải cần sửa |
| 6 | Mã chạy được đầu kỳ | Xong | Trên `dev`: `index.html`, `pages/login.html`, `pages/register.html`, `pages/visitor-track-air-quality.html`, `visitor-track-water.html`, `visitor-track-climate.html`, `visitor-track-recycle.html`, `pages/visitor-recycle-game.html` + chatbot Trợ lý Xanh |
| 7 | Quy trình Git: nhánh, PR, review | Xong | PR #3, #4, #5 merge vào `dev`; PR #7 merge 04/12; PR #8 (thiết kế) và #9 (8 màn SV1) đang chờ review |
| 8 | Khai báo sử dụng AI | Xong phần đầu kỳ | `docs/ai-usage-report.md` — công cụ, prompt chính, phần AI sinh vs nhóm sửa, lỗi gặp phải; bản đầy đủ hoàn thiện ở Mốc 4 |

## 2. Việc còn lại của Mốc 1 và người xử lý

| Việc | Người | Ghi chú |
|---|---|---|
| Sửa 10 dòng chữ tràn mép phải trong `17-login`, `18-register`, `19-forgot-password`, `23-403` (và 1 dòng sát ngưỡng ở `24-404`), chạy lại `node design/generate-wireframes.mjs`, nộp thành PR khác vào `dev` | SV3 | PR #8 đã merge 04/12 trước khi bản review kịp gửi, nên phần sửa chuyển thành việc nối tiếp trên `dev`. Tọa độ `x/y` từng dòng nằm ở comment review trong PR #8 |
| Nhập 8 frame 17–24 vào Figma page `06 · Desktop dùng chung`; nhập lại frame `00-sitemap` (đã đổi 1 dòng) | SV3 | Kéo thả một lượt 8 tệp trong `design/wireframes/` |
| Sửa luôn 3 frame mobile tràn khung 375px (`mobile-01-index`, `mobile-05-assistant-widget`, `mobile-07-recycle-game`) | SV3 | Cùng lỗi cột ghi chú với 8 frame trên, không chặn Mốc 1 |
| Cập nhật thẻ công việc trên LMS: Todo → Done, kèm link repo và link các PR đã merge | SV1 (bạn Việt) | Qoder không truy cập được LMS |
| Chốt lại với nhóm: video OBS tính ở Mốc 1 hay Mốc 4 | Cả nhóm | `docs/project-proposal.md` mục 11 xếp video ở Mốc 4, còn `docs/team-assignment.md` mục 6 đưa video vào định nghĩa hoàn thành mỗi màn → hai tài liệu đang khác nhau |

## 3. Hai điểm cần thống nhất trong nhóm (phát hiện khi rà)

1. **`main` đang đi trước `dev`.** Ngày 04/12, PR #10 (trùng nội dung PR #9, base `main`, thân trống) đã được merge vào `main` ở commit `a65a112`, nên bản GitHub Pages đã có 8 màn SV1 trong khi `dev` chưa có. Điều này trái quy ước đang ghi ở `docs/team-assignment.md` mục 4: "Không commit trực tiếp vào `main`; chỉ merge vào `main` ở Mốc 4". Hướng xử lý: hoàn tác `main` về `0794e60` (nút **Revert** trên PR #10), còn 8 màn vẫn nằm trên nhánh `feature/sv1-student-screens` và PR #9 để review vào `dev` đúng luồng.
2. **PR #1 và #2 đóng mà chưa merge.** Hai PR "khung màn hình" của SV1/SV2 closed với `merged = false`. Đây không phải thiếu sót (khung đã được làm lại bản hoàn chỉnh), nhưng nếu giảng viên hỏi về lịch sử PR thì nhóm cần giải thích được.

## 4. Cách tự kiểm tra trước khi bấm nộp Mốc 1

```bash
git fetch origin
git ls-tree -r --name-only origin/dev -- design/wireframes | wc -l   # 38 — PR #8 đã merge ngày 04/12
git ls-tree -r --name-only origin/dev -- pages                        # 8 trang đã có mã
git log --oneline -4 origin/dev                                       # merge PR #3, #4, #5, #7, #8
```

Mở thử trên trình duyệt (Live Server hoặc GitHub Pages): trang chủ hiển thị 4 thẻ chặng, trang chặng làm được 15 câu, trò chơi phân loại rác chơi hết một vòng, đăng nhập/đăng ký chạy và điều hướng đúng.

## 5. Kết luận

Mốc 1 **đã đủ điều kiện nộp về tài liệu và repo**: 6/8 hạng mục xong hẳn, hạng mục thiết kế còn hai việc nhỏ của SV3 (sửa 10 dòng chữ tràn — PR #8 đã merge nên làm ở PR nối tiếp — và nhập 8 frame vào Figma page `06 · Desktop dùng chung`). Ba việc cần chốt trước hạn 06/12: cập nhật trạng thái thẻ trên LMS, thống nhất video OBS thuộc Mốc 1 hay Mốc 4, và hoàn tác `main` về `0794e60` do PR #10 merge nhầm. Sau khi nộp Mốc 1, công việc Mốc 2 (hạn 20/12, ≥70% số màn) tiếp tục ở PR #9 và các màn của SV2/SV3.
