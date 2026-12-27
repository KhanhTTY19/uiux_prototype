# Cần cập nhật gì trong Assignment 1, 2, 3

Dành cho cả nhóm, dùng khi gộp Final Report. Prototype đã chốt, nên report phải nói cùng một thứ với prototype. **Chưa sửa file gốc nào.**

Cột "Mức": **Bắt buộc** là chỗ sai hoặc mâu thuẫn, thầy đọc sẽ thấy. **Nên** là chỗ làm report khớp và chắc hơn.

## Assignment 1

| Chỗ | Đang ghi | Sửa thành | Mức |
|---|---|---|---|
| Phụ lục nhật ký phỏng vấn | 16 trao đổi, ngày 06-11 | Nhật ký chính thức 20 lượt, ngày 08-11-2026 | Bắt buộc |
| Bảng bằng chứng R02 | Log 14 | Lượt 20 | Bắt buộc |
| R04 | Log 4 | Lượt 3, 4 | Bắt buộc |
| R08 | Log 13 | Lượt 15 | Bắt buộc |
| R10 | Log 2, 3, 16 | Lượt 2, 6 | Bắt buộc |
| R11 | Log 7, 15 | Lượt 7, 8 | Bắt buộc |
| R12 | Log 5 và "log 6: Long ước tính ghi giấy 1 đến 2 phút" | Giữ lượt 5. **Bỏ câu của Long**, nhật ký chính thức không có. Thay bằng "có khi cả phút mới xong một giường" của Hương, lượt 5 | Bắt buộc |
| R13 | Log 10 | Lượt 10, 12 | Bắt buộc |
| R14 | Log 11 | Lượt 16 | Bắt buộc |
| R15 | Log 12, 13 | Lượt 15, 17 | Bắt buộc |
| Các dòng "Meeting row n" | Gộp chung với nhật ký | Tách cột riêng: "buổi đóng vai của sinh viên", nguồn yếu hơn. Tablet dùng chung và ghi offline **chỉ** được xác nhận ở buổi này | Bắt buộc |
| `Usability_requirement`, mục giả định | "no meeting record was supplied", ngôn ngữ chưa chốt | Đã có biên bản buổi đóng vai. Ngôn ngữ sản phẩm là tiếng Anh | Bắt buộc |
| Mốc 10 giây | UR02 coi là mục tiêu để thử, `Usability_requirement` bắt mọi lần đều dưới 10 giây | Chọn một: mục tiêu để thử, tính từ lúc mở form đến Submit, **không tính lúc đọc monitor**. Lý do ở phần KLM bên dưới | Bắt buộc |
| Persona | Khác nhau chủ yếu ở tuổi và tính cách | Thêm cột "việc làm trong app": Hương ghi khi bị ngắt, Long ghi khi ngại máy, Trung đọc xu hướng, Loan soát cả ca, Khôi giữ thiết bị | Nên |
| Pin | Chỉ nêu là mối lo của Long | Đã có trong prototype: mức pin luôn hiện, nhắc ở 15 %, ở 5 % bảo ghi giấy | Nên |

## Assignment 2

| Chỗ | Đang ghi | Sửa thành | Mức |
|---|---|---|---|
| Trang bìa | Trịnh Hồng **An** | Trịnh Hồng **Anh** (các file khác đều ghi Anh) | Bắt buộc |
| 1.1 Đăng nhập | "Enter credentials", không nói loại nào | Chọn tên, PIN 4 số, sai 3 lần chờ 30 giây, tự khoá sau 2 phút | Bắt buộc |
| 1.2 Xác nhận bệnh nhân | So tên và mã đang hiện rồi `Confirm` | Chạm đúng mã đọc được trên vòng tay trong bốn mã. Nhánh sai: mã của ai, giường nào | Bắt buộc |
| 1.3 Nhập số | | Thêm: tự sang ô khi chắc chắn, `Not obtained` + lý do → `Incomplete`, số không thể có bị từ chối | Nên |
| 1.4 Nháp | "Retain entered fields as Draft", không nói lưu lúc nào | Lưu từng chữ số. Thêm nhánh **điều dưỡng vắng mặt**: người khác đo lại dưới tên mình, chủ nháp quay lại phải so sánh trước khi gửi | Bắt buộc |
| 1.5 Offline | | Thêm: sửa được khi còn chờ gửi, gửi lại cùng mã | Nên |
| 1.7 Sửa | "Correction or void request" | Prototype không có yêu cầu huỷ. Có ba loại: sai số, sai giờ, sai bệnh nhân (bản ghi được chuyển sang đúng người, bản cũ gạch đi). Người duyệt là **giả định** (lượt 18 chưa trả lời) | Nên |
| 1.9 Soát cả khoa | | Thêm: xem một vòng hoặc cả ca, đổi sang xem từng chỉ số, hỏi điều dưỡng | Nên |
| 10 task và 7 flow | Không có bảng nối | Thêm bảng: Routine = 1.1, 1.2, 1.3. Resuming = 1.4. Wi-Fi loss = 1.5. Abnormal = 1.6. Correction = 1.7. Patient progress = 1.8. End of shift = 1.9, 1.10 | Nên |
| Mỗi flow | Nhánh phụ nằm rải rác trong Plan 0 và sơ đồ | Gom thành mục "Khi chuyện không như ý", lấy bảng ở phần 5 của `design-decisions.md`. Thầy hay hỏi chỗ này | Bắt buộc |

## Assignment 3

| Chỗ | Đang ghi | Sửa thành | Mức |
|---|---|---|---|
| Sitemap | Có tab Record, 14 màn | Bỏ tab Record. Thêm Corrections và màn so sánh, tổng 16 màn. Export vào được từ Ward review và từ Drafts & sync. Design System là trang riêng | Bắt buộc |
| Wireframe | 14 màn mức vừa | Giữ làm "bản đầu", đặt cạnh ảnh Hi-Fi trong `docs/screens/`, dùng bảng ở phần 6 của `design-decisions.md` để nói khác gì | Bắt buộc |
| Mã bệnh nhân | Wireframe P-001 đến P-012, storyboard ICU-14089 và ICU-14106 | Thống nhất ICU-14xxx như prototype | Bắt buộc |
| Mã bản ghi | OBS-214 | T3-214: mã có tên tablet nên không trùng khi ghi offline | Bắt buộc |
| Tablet T-02 | Bay B | Bay C | Bắt buộc |
| Bed 06 | Storyboard, journey: D. Hoang | Prototype: Nguyen Thi Mai Anh, cùng mã ICU-14106. Đổi tên trong storyboard và journey. Bed 05 (M. Nguyen) đã khớp Nguyen Thi Mai | Bắt buộc |
| Mã đợt nằm viện | A-2026-114 | E-52 | Nên |
| Ghi chú khi đo lại | "Possible artefact" | Ba nút: Patient moving, Probe repositioned, Reading uncertain | Nên |
| Export | "Approved ward chart" | "Draft layout", chưa bệnh viện nào duyệt | Bắt buộc |
| Từ trạng thái | Mỗi tài liệu một kiểu | Dùng đúng bộ từ của prototype: Draft, Pending sync, Shared, Due now, Missing, Incomplete, Unknown, Repeat, Amended | Bắt buộc |
| Evaluation, câu kết | "Next step: build a clickable prototype" | Đã có prototype và đã test chức năng. **Test người dùng vẫn chưa làm** | Bắt buộc |
| Evaluation, sáu test case của developer | "To run once the app is built" | Đã chạy, kết quả ở `test-report.md`, phần 2 | Bắt buộc |

### KLM, tính lại theo prototype

Dùng đúng các hằng số của Assignment 3: nghĩ 1,35 s, đưa tay tới nút 1,10 s, chạm 0,20 s, một phím số 0,28 s. Đây là **dự đoán**, không phải kết quả đo.

| Bước | Giây |
|---|---|
| Tìm và chạm giường | 2,65 |
| Đọc vòng tay | 1,35 |
| Tìm mã khớp trong bốn mã (mới, thay cho bước đọc lại tên) | 1,35 |
| Chạm mã | 1,30 |
| Đọc sáu số trên monitor | 8,10 |
| Gõ 14 chữ số, không phải bấm sang ô | 3,92 |
| Review & submit | 1,30 |
| Kiểm tra | 1,35 |
| Submit | 1,30 |
| **Tổng** | **22,62** |
| *Từ lúc mở form đến Submit, không tính đọc monitor* | *7,87* |

Assignment 3 ghi tổng 21,55 s. Bước vòng tay dài hơn một chút, đổi lại không thể bấm xác nhận mà chưa nhìn. Khi viết report nên nói rõ mốc 10 giây chỉ có nghĩa khi định nghĩa rõ tính từ đâu.

## Phần mới cho Final Report

- Hình prototype Hi-Fi và địa chỉ mở thử.
- Bảng yêu cầu → lượt phỏng vấn → màn → test, và hai mâu thuẫn X1, X2.
- Bảng lỗi tìm thấy → đã sửa, từ `test-report.md`.
- Bảng phân công thật của 7 người. **Chưa có**, nhóm trưởng điền.
- Kết quả test với găng và với người thật. **Chưa có**, xem phần 5 của `test-report.md`.
