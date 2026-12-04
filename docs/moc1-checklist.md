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
| 5 | Thiết kế Figma | **Còn treo** | File: `design/figma-link.txt`. Bộ nguồn SVG đã đủ **38 tệp** trên `dev` (PR #8 merge 04/12, commit `6766248`): sitemap (1) + 16 màn nghiệp vụ + 4 trang chặng + trò chơi + trợ lý + 7 mobile + 8 màn dùng chung 17–24. **8 frame 17–24 chưa nhập Figma page `06 · Desktop dùng chung`**. Đo lại toàn bộ 38 tệp theo metric Arial: không dòng nào tràn khung, chỉ 1 nhãn tràn 8px qua viền panel ở `mobile-05-assistant-widget.svg` (bản sửa ở `design/sua-nhan-tran-panel` @ `da0003e`) |
| 6 | Mã chạy được đầu kỳ | Xong | Trên `dev`: `index.html`, `pages/login.html`, `pages/register.html`, `pages/visitor-track-air-quality.html`, `visitor-track-water.html`, `visitor-track-climate.html`, `visitor-track-recycle.html`, `pages/visitor-recycle-game.html` + chatbot Trợ lý Xanh |
| 7 | Quy trình Git: nhánh, PR, review | Xong | PR #3, #4, #5, #7, #8 đã merge vào `dev`; đang chờ review: PR #11 (bảng này), PR #13 (hoàn tác `main`), PR từ nhánh `design/sua-nhan-tran-panel` |
| 8 | Khai báo sử dụng AI | Xong phần đầu kỳ | `docs/ai-usage-report.md` — công cụ, prompt chính, phần AI sinh vs nhóm sửa, lỗi gặp phải; bản đầy đủ hoàn thiện ở Mốc 4 |

## 2. Việc còn lại của Mốc 1 và người xử lý

| Việc | Người | Ghi chú |
|---|---|---|
| Mở PR từ `design/sua-nhan-tran-panel` @ `da0003e` vào `dev` rồi merge | SV1 tạo, SV2 hoặc SV3 review | Nhãn `Số liệu demo mới nhất (không thời gian thực):` tràn 8px qua viền hộp 249px ở `mobile-05-assistant-widget.svg`; sửa 1 dòng trong generator + 2 tệp SVG. **Con số "10 dòng tràn" trong comment review PR #8 là lỗi thước đo của người review, không phải lỗi wireframe — SV3 không cần sửa các frame 17–24** |
| Merge PR #13 (revert) vào `main`, rồi bấm **Close pull request** trên PR #9 | SV3 là chủ repo nên merge `main`; đóng PR #9 do bạn Việt quyết | Qoder không tự merge `main`, và thao tác đóng PR #9 bị chặn vì chưa được ủy quyền rõ ràng. Mã Mốc 2 vẫn còn ở nhánh `feature/sv1-student-screens`, tag `backup-sv1-8-man`, `sv1-work-706be3b.bundle`, `sv1-moc2.patch` |
| Nhập 8 frame 17–24 vào Figma page `06 · Desktop dùng chung`; nhập lại frame `00-sitemap` (đã đổi 1 dòng) | SV3 | Kéo thả một lượt 8 tệp trong `design/wireframes/` |
| Bỏ việc "sửa 3 frame mobile tràn khung 375px" | SV3 | Đo lại: `mobile-01-index`, `mobile-05-assistant-widget`, `mobile-07-recycle-game` đều nằm trong khung 375px; `mobile-07` sát mép nhất (chữ cuối kết thúc tại x=368, vẫn còn 7px) |
| Cập nhật thẻ công việc trên LMS: Todo → Done, kèm link repo và link các PR đã merge | SV1 (bạn Việt) | Qoder không truy cập được LMS |
| Chốt lại với nhóm: video OBS tính ở Mốc 1 hay Mốc 4 | Cả nhóm | `docs/project-proposal.md` mục 11 xếp video ở Mốc 4, còn `docs/team-assignment.md` mục 6 đưa video vào định nghĩa hoàn thành mỗi màn → hai tài liệu đang khác nhau |

## 3. Hai điểm cần thống nhất trong nhóm (phát hiện khi rà)

1. **`main` đã đi trước `dev`, nay đã có PR hoàn tác.** Ngày 04/12, PR #10 (trùng nội dung PR #9, base `main`, thân trống) merge vào `main` ở `a65a112`, đẩy 28 tệp mã Mốc 2 (+5957/−158) lên bản Pages trong khi `dev` chưa có và chưa qua review — trái quy ước ở `docs/team-assignment.md` mục 4: "Không commit trực tiếp vào `main`; chỉ merge vào `main` ở Mốc 4". Đã xử lý: commit `a740efa` trên nhánh `revert/sv1-moc2-from-main` dùng `git revert -m 1 a65a112` đưa toàn bộ `index.html`, `pages/`, `js/`, `css/`, `assets/data/db.json` về đúng `0794e60`, và **PR #13** mở vào `main` để merge. Tài liệu Mốc 1 không bị ảnh hưởng (PR #12 merge `docs/moc1-checklist.md` riêng). Chiều ngược lại cũng lệch: `dev` đang hơn `main` ở PR #7 và #8, sẽ theo luồng `dev` → `main` bình thường.
2. **PR #1 và #2 đóng mà chưa merge.** Hai PR "khung màn hình" của SV1/SV2 closed với `merged = false`. Đây không phải thiếu sót (khung đã được làm lại bản hoàn chỉnh), nhưng nếu giảng viên hỏi về lịch sử PR thì nhóm cần giải thích được.

## 4. Cách tự kiểm tra trước khi bấm nộp Mốc 1

```bash
git fetch origin
git ls-tree -r --name-only origin/dev -- design/wireframes | wc -l   # 38 — PR #8 đã merge ngày 04/12
git ls-tree -r --name-only origin/dev -- pages                        # 8 trang đã có mã
git log --oneline -4 origin/dev                                       # merge PR #3, #4, #5, #7, #8
git diff --stat 0794e60 revert/sv1-moc2-from-main -- index.html pages js css assets/data/db.json   # rỗng = PR #13 đưa main về đúng Mốc 1
```

Kiểm tra `main` sau khi merge PR #13: `git ls-tree -r --name-only origin/main -- pages | wc -l` vẫn ra 8, không còn `pages/student-*.html` hay `js/modules/chart.js`, và `docs/moc1-checklist.md` vẫn còn.

Cách đo chữ trong wireframe (dùng cho cả lần rà sau): ước lượng bề rộng mỗi `<text>` bằng bảng advance width của Arial theo từng ký tự, bỏ dấu thanh/dấu mũ về chữ cái gốc, nhân `font-size`, tính cả `text-anchor="middle"`, rồi so với mép panel chứa nó. Không dùng cách chia ký tự thành nhóm rộng/hẹp: tiếng Việt có dấu bị tính quá rộng nên sinh báo động giả, đó chính xác là lý do comment review trong PR #8 nêu sai "10 dòng tràn".

Mở thử trên trình duyệt (Live Server hoặc GitHub Pages): trang chủ hiển thị 4 thẻ chặng, trang chặng làm được 15 câu, trò chơi phân loại rác chơi hết một vòng, đăng nhập/đăng ký chạy và điều hướng đúng.

## 5. Kết luận

Mốc 1 **đã đủ điều kiện nộp về tài liệu và repo**: 6/8 hạng mục xong hẳn. Hạng mục thiết kế chỉ còn việc tay của SV3 là nhập 8 frame 17–24 vào Figma page `06 · Desktop dùng chung` và nhập lại `00-sitemap`; phần dây chữ tràn nêu trong review PR #8 đã đo lại và chỉ còn một nhãn thật sự tràn, bản sửa nằm ở `design/sua-nhan-tran-panel`. Bốn việc cần chốt trước hạn 06/12: merge PR #13 để `main` về đúng phạm vi Mốc 1, đóng PR #9 (mã Mốc 2 giữ trên nhánh, làm lại thành PR Mốc 2), cập nhật trạng thái thẻ trên LMS, và thống nhất video OBS thuộc Mốc 1 hay Mốc 4. Sau khi nộp Mốc 1, công việc Mốc 2 (hạn 20/12, ≥70% số màn) tiếp tục từ nhánh `feature/sv1-student-screens` @ `706be3b` cộng các màn của SV2/SV3.
