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
| 5 | Thiết kế Figma | **Còn treo** | File: `design/figma-link.txt`. Bộ nguồn SVG có **40 tệp** `design/wireframes/`: sitemap (1) + 16 màn nghiệp vụ + `06b` + 4 trang chặng + trò chơi + trợ lý + 8 màn dùng chung 17–24 + `17b` + 7 mobile. Ngày 05/12 vẽ lại sidebar/menu theo đúng nhãn `js/shell.js`, tách 06 (sinh viên chỉ xem) / 06b (giảng viên–quản trị nhập số liệu) và 17 (chọn vai trò) / 17b (nhập tài khoản). **Trong Figma mới nhập 30 frame hôm 02/12**; còn thiếu page `06 · Desktop dùng chung` (9 frame) và frame `06b`, còn `00-sitemap` / `06` / `17` phải xoá rồi nhập lại. Đo lại toàn bộ khung theo metric Arial: không dòng nào tràn, mép phải lớn nhất x=1354 trên khung 1440px |
| 6 | Mã chạy được đầu kỳ | Xong | Trên `dev`: `index.html`, `pages/login.html`, `pages/register.html`, `pages/visitor-track-air-quality.html`, `visitor-track-water.html`, `visitor-track-climate.html`, `visitor-track-recycle.html`, `pages/visitor-recycle-game.html` + chatbot Trợ lý Xanh |
| 7 | Quy trình Git: nhánh, PR, review | Xong | PR đã merge: #3, #4, #5, #6, #7, #8, #10, #12, #13, #14, #15, #16. PR do SV3 mở đều có duyệt chéo (#3, #4, #5, #7, #8 do SV1; #16 do SV2), PR #11 của SV1 do SV3 duyệt và merge 05/12. Điểm chưa đều: SV2 chưa có PR nào, commit đang push thẳng `main` |
| 8 | Khai báo sử dụng AI | Xong phần đầu kỳ | `docs/ai-usage-report.md` — công cụ, prompt chính, phần AI sinh vs nhóm sửa, lỗi gặp phải; bản đầy đủ hoàn thiện ở Mốc 4 |

## 2. Việc còn lại của Mốc 1 và người xử lý

| Việc | Người | Ghi chú |
|---|---|---|
| ~~Mở PR từ `design/sua-nhan-tran-panel` @ `da0003e`~~ **XONG** — đã merge qua PR #14 (`dev`) và PR #15 (`main`) ngày 04/12 | SV1 | Nhãn `Số liệu demo mới nhất (không thời gian thực):` từng tràn 8px qua viền hộp ở `mobile-05-assistant-widget.svg`. **Con số "10 dòng tràn" trong comment review PR #8 là lỗi thước đo của người review, không phải lỗi wireframe — các frame 17–24 không cần sửa** |
| ~~Merge PR #13 (hoàn tác) vào `main`, đóng PR #9~~ **XONG** — #13 merge 04/12, #9 đóng 04/12 | SV1 / SV3 | `main` về đúng phạm vi Mốc 1; mã Mốc 2 vẫn giữ ở nhánh `feature/sv1-student-screens`, tag `backup-sv1-8-man`, `sv1-work-706be3b.bundle`, `sv1-moc2.patch` |
| Nhập 9 frame màn dùng chung (17, 17b, 18–24) vào Figma page `06 · Desktop dùng chung`, thêm `06b` cạnh frame 06, xoá và nhập lại `00-sitemap`, `06`, `17` | SV3 | Nguồn: `design/wireframes/` sau PR #17 (40 tệp). Kéo thả một lượt rồi bọc thành Frame bằng Ctrl+Alt+G |
| Bỏ việc "sửa 3 frame mobile tràn khung 375px" | SV3 | Đo lại: `mobile-01-index`, `mobile-05-assistant-widget`, `mobile-07-recycle-game` đều nằm trong khung 375px; `mobile-07` sát mép nhất (chữ cuối kết thúc tại x=368, vẫn còn 7px) |
| Cập nhật thẻ công việc trên LMS: Todo → Done, kèm link repo và link các PR đã merge | SV1 (bạn Việt) | Qoder không truy cập được LMS |
| Chốt lại với nhóm: video OBS tính ở Mốc 1 hay Mốc 4 | Cả nhóm | `docs/project-proposal.md` mục 11 xếp video ở Mốc 4, còn `docs/team-assignment.md` mục 6 đưa video vào định nghĩa hoàn thành mỗi màn → hai tài liệu đang khác nhau |

## 3. Hai điểm cần thống nhất trong nhóm (phát hiện khi rà)

1. **`main` đã đi trước `dev`, nay đã có PR hoàn tác.** Ngày 04/12, PR #10 (trùng nội dung PR #9, base `main`, thân trống) merge vào `main` ở `a65a112`, đẩy 28 tệp mã Mốc 2 (+5957/−158) lên bản Pages trong khi `dev` chưa có và chưa qua review — trái quy ước ở `docs/team-assignment.md` mục 4: "Không commit trực tiếp vào `main`; chỉ merge vào `main` ở Mốc 4". Đã xử lý: commit `a740efa` trên nhánh `revert/sv1-moc2-from-main` dùng `git revert -m 1 a65a112` đưa toàn bộ `index.html`, `pages/`, `js/`, `css/`, `assets/data/db.json` về đúng `0794e60`, và **PR #13** mở vào `main` để merge. Tài liệu Mốc 1 không bị ảnh hưởng (PR #12 merge `docs/moc1-checklist.md` riêng). Chiều ngược lại cũng lệch: `dev` đang hơn `main` ở PR #7 và #8, sẽ theo luồng `dev` → `main` bình thường.
2. **PR #1 và #2 đóng mà chưa merge.** Hai PR "khung màn hình" của SV1/SV2 closed với `merged = false`. Đây không phải thiếu sót (khung đã được làm lại bản hoàn chỉnh), nhưng nếu giảng viên hỏi về lịch sử PR thì nhóm cần giải thích được.

## 4. Cách tự kiểm tra trước khi bấm nộp Mốc 1

```bash
git fetch origin
git ls-tree -r --name-only origin/main -- design/wireframes | wc -l   # 40 — sau khi merge PR #17
git ls-tree -r --name-only origin/main -- pages | wc -l               # 8 trang đã có mã (login, register, 4 chặng, trò chơi)
git log --oneline -6 origin/main                                      # merge PR #12, #13, #15 + bảng tin AQI
git log --oneline origin/dev..origin/main                             # các commit main đang trước dev (cần PR main -> dev)
```

Kiểm tra `main` sau khi merge PR #13: `git ls-tree -r --name-only origin/main -- pages | wc -l` vẫn ra 8, không còn `pages/student-*.html` hay `js/modules/chart.js`, và `docs/moc1-checklist.md` vẫn còn.

Cách đo chữ trong wireframe (dùng cho cả lần rà sau): ước lượng bề rộng mỗi `<text>` bằng bảng advance width của Arial theo từng ký tự, bỏ dấu thanh/dấu mũ về chữ cái gốc, nhân `font-size`, tính cả `text-anchor="middle"`, rồi so với mép panel chứa nó. Không dùng cách chia ký tự thành nhóm rộng/hẹp: tiếng Việt có dấu bị tính quá rộng nên sinh báo động giả, đó chính xác là lý do comment review trong PR #8 nêu sai "10 dòng tràn".

Mở thử trên trình duyệt (Live Server hoặc GitHub Pages): trang chủ hiển thị 4 thẻ chặng, trang chặng làm được 15 câu, trò chơi phân loại rác chơi hết một vòng, đăng nhập/đăng ký chạy và điều hướng đúng.

## 5. Kết luận

Mốc 1 **đã đủ điều kiện nộp về tài liệu và repo**: 7/8 hạng mục xong hẳn. Hạng mục thiết kế chỉ còn việc tay của SV3 là nhập 40 khung trong `design/wireframes/` vào file Figma (page `06 · Desktop dùng chung` 9 frame, thêm `06b`, thay `00-sitemap` / `06` / `17`) rồi bật quyền "Anyone with the link – Can view" và cập nhật link vào LMS. Bốn việc cần chốt trước hạn 06/12: merge PR #17 (bộ wireframe 40 khung) vào `main`, mở PR `main -> dev` để hai nhánh kịp nhau, cập nhật trạng thái thẻ công việc trên LMS, và thống nhất video OBS thuộc Mốc 1 hay Mốc 4. Sau khi nộp Mốc 1, công việc Mốc 2 (hạn 20/12, ≥70% số màn) tiếp tục từ nhánh `feature/sv1-student-screens` @ `706be3b` cộng các màn của SV2/SV3.
