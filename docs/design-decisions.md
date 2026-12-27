# Quyết định thiết kế

Dành cho cả nhóm: đọc trước khi vấn đáp, rồi dùng lại khi viết report. Mỗi quyết định đều có nút `Why?` ngay trong app để chỉ trực tiếp.

**Nguồn.** "Lượt n" là lượt thứ n trong nhật ký phỏng vấn chính thức ngày 08-11-2026 (20 lượt, giảng viên cung cấp). Buổi họp do sinh viên đóng vai khách hàng là nguồn riêng, yếu hơn, ghi rõ là "buổi đóng vai". Cái gì không ai nói thì ghi là **giả định**.

## 1. Yêu cầu nào, ở lượt nào, nằm ở màn nào

| Yêu cầu | Lượt | App làm gì | Màn | Test |
|---|---|---|---|---|
| H1. Găng và gel, bấm không ăn hoặc nhảy lung tung | 1 | Phím số riêng khoảng 24 × 23 mm trên tablet 10,9 inch, ăn ngay khi ngón chạm xuống, khe giữa hai phím vẫn tính cho phím gần nhất, chạm nảy bị bỏ. Có nút khoá chạm 20 giây để lau kính | 01, 04, 11 | E05, E06, E07, E22, E29, E39, E47, E51, E52 |
| H2. Ca đêm tối, không được phát tiếng | 2, 6 | Giao diện tối tự bật từ 21:00 đến 06:00, có thể chọn tay. Không có âm thanh. Cảnh báo là icon + chữ + số | Mọi màn | E25, L9 |
| H3. Vẫn phải ghi giấy song song | 7, 8 | Sau khi gửi hiện một hàng số theo thứ tự phiếu để chép. In được. App không hứa bỏ giấy | 06, 13 | F1.1, F7.2 |
| H4. Hay bị gọi đi, quên nhập tới đâu, nhập lại từ đầu vì sợ sai | 3, 4 | Lưu từng chữ số. Nháp gắn với bệnh nhân và người gõ. Quay lại đúng ô đang dở, nháp hiện ngay trên màn đầu. Màn kiểm tra có số cũ và chênh lệch | 02, 04, 05, 07 | F2.1, F2.2, E03, E15 |
| H5. Ghi nhầm giường 5 sang giường 6 | 10, 11 | Phải chạm đúng mã đọc trên vòng tay trong bốn mã. Sai thì báo mã đó là của ai. Hai tên gần giống nhau được nhắc trước | 03 | E01, E14 |
| H6. Mong dưới 10 giây một giường | 5 | 18 lần chạm cho một giường, trong đó 14 là chữ số. Tự sang ô khi chắc chắn số đã xong. Giờ đo điền sẵn | 03, 04, 05 | F1.1 |
| H7. Máy báo 82 % mà bệnh nhân vẫn nói chuyện: nhìn người, đo lại | 12, 13, 14 | Nhận số, đánh dấu lặng, nút đo lại một chỉ số. Hai số đứng cạnh nhau, không số nào bị xoá | 04, 08, 09 | F4.1, F4.2 |
| H8. Cuối ca lật từng tờ, không yên tâm với một con số | 16 | Cả ca trên một bảng 12 giường × 8 vòng, đổi sang xem từng chỉ số thật, chạm ô nào mở chi tiết ô đó | 12, 13 | F7.1 |
| Cảnh báo sớm, nhìn là biết đi lên hay đi xuống, sợ báo động giả | 15 | Năm chỉ số trên một trục giờ. Khoảng trống để trống. Không mũi tên, không điểm số, không chữ "xấu đi" | 08, 10 | F6.1 |
| Phải biết rõ ai nhập, máy dùng chung hay riêng chưa rõ | 19 | Tên người nhập ở mọi bản ghi, khoá một chạm, nháp chỉ chủ nhân thấy | 01, mọi màn | E17, F2.1 |
| Wi-Fi không đều, chưa ai biết điều dưỡng làm gì lúc mất mạng | 20 | Ghi bình thường khi mất mạng, tự gửi khi có lại, vẫn một mã | 05, 06, 07, 14 | F3.1, F3.2, E19 |

### Hỏi câu gì mới ra được yêu cầu đó

| | Nhóm hỏi | Khách hàng trả lời (trích nhật ký) |
|---|---|---|
| H1 | Lúc ghi tay chị thế nào, có đeo găng không? (lượt 1) | "lúc nào chị cũng đeo găng, tay còn dính gel sát khuẩn nữa. Nên màn hình cảm ứng hay bấm không ăn, hoặc nhảy lung tung" |
| H2 | Ca đêm hoạt động trong điều kiện nào? (lượt 2) | "phòng tối, đèn để mờ [...] không được phát ra tiếng" |
| H3 | Phiếu giấy có còn bắt buộc, có app thì bỏ được không? (lượt 7) | "quy định vẫn bắt ghi song song trên phiếu giấy, nên điều dưỡng phải nhập hai lần" |
| H4 | Kể lại ca trực gần nhất, từ lúc đo đến lúc ghi xong (lượt 3) | "đang nhập dở là hay bị ngắt lắm [...] quay lại là quên mình nhập tới đâu" |
| H5 | Có khi nào lấy nhầm phiếu giường kế bên? (lượt 10) | "Có một lần anh ghi nhầm giường 5 sang giường 6" |
| H6 | Mong nhiều nhất bao lâu cho một lần ghi? (lượt 5) | "mỗi giường nhập xong dưới 10 giây" |
| H7 | Máy hiện 82 % mà bệnh nhân vẫn nói chuyện thì làm gì? (lượt 12, 14) | "người đang nói chuyện bình thường mà hiện số đó thì anh không tin liền đâu" |
| H8 | Cuối ca cô kiểm tra cả khoa như thế nào? (lượt 16) | "nếu chỉ đưa cho cô một con số hay một cái danh sách thì cô thấy cũng không yên tâm lắm" |
| X1 | Có ai trong khoa muốn khác với bác sĩ không? (lượt 15) | "Lãnh đạo thì muốn dữ liệu nhập đầy đủ [...] Nhưng điều dưỡng thì lại muốn nhập càng ít càng tốt" |
| X2 | Có sai sót thì bệnh viện và điều dưỡng nghĩ khác nhau thế nào? (lượt 17) | "Bệnh viện thì chắc muốn app lưu lại hết [...] các em điều dưỡng thì cô biết là sợ lắm" |

## 2. Hai mâu thuẫn giữa người dùng

**X1. Dữ liệu đầy đủ với nhập càng ít càng tốt** (lượt 15)

- *Ai muốn gì:* lãnh đạo muốn đủ và theo một chuẩn. Điều dưỡng muốn nhập ít.
- *Chọn:* sáu chỉ số là bộ chuẩn. Không đo được thì chạm `Not obtained` và một lý do, tức hai chạm. Vòng đó hiện `Incomplete, 5 of 6`, không bao giờ được tính là đủ, đồng nghiệp bổ sung sau được. Mọi thứ khác tự điền hoặc là nút bấm tuỳ chọn.
- *Đánh đổi:* điều dưỡng mất hai chạm để bỏ một ô. Lãnh đạo chấp nhận có vòng thiếu, nhưng biết thiếu gì và vì sao.
- *Bấm ở:* 04 `Not obtained`, 12 ô `5 of 6` của Bed 10 lúc 19:00.

**X2. Truy vết mọi thay đổi với sợ bị quy trách nhiệm** (lượt 17)

- *Ai muốn gì:* bệnh viện muốn biết ai nhập, sửa gì, lúc nào. Điều dưỡng sợ bị nhắc tên.
- *Chọn:* ranh giới là lúc số được **chia sẻ**. Trước đó người gõ sửa thoải mái, không để lại vết, vì chưa ai dựa vào số đó. Sau đó phải xin sửa, người thứ hai duyệt, bản gốc giữ nguyên. Lời lẽ trung tính ("Typing slip"). Loan bấm `Ask Huong` để hỏi, không có nút đánh lỗi. Máy không chắc thì ghi `Unknown`, không ghi `Missing`.
- *Đánh đổi:* bệnh viện không có vết của lần sửa trước khi chia sẻ. Điều dưỡng phải chờ duyệt, bù lại ai xem cũng thấy ngay số đó đang được xin sửa.
- *Bấm ở:* 06 `Undo`, 11, Corrections, 12 `Ask Huong`.

## 3. Luật chung cho mọi màn

1. **Thêm và sửa chỉ có một luật:** chưa chia sẻ thì tự sửa, đã chia sẻ thì xin sửa. Áp dụng cho số đo, giờ đo và nhầm bệnh nhân.
2. **Back** luôn ở góc trái và ghi rõ về đâu. Dữ liệu đã lưu sẵn nên không hỏi "có muốn lưu không".
3. Mỗi màn **nhiều nhất một nút đậm**. Việc làm mất dữ liệu không bao giờ là nút đậm và luôn hỏi lại.
4. **Một trạng thái, một từ, một icon** ở mọi màn: Draft, Pending sync, Shared, Due now, Missing, Incomplete, Unknown, Repeat, Amended.
5. Từ lúc màn mới hiện ra, các nút bỏ qua chạm trong 0,42 giây. Phím số ở xa chỗ vừa chạm thì vẫn ăn ngay, để không mất chữ số đầu. `Submit` không nằm chỗ `Review` vừa nằm.
6. Màu đậm chỉ cho việc phải làm (`Due now`, `Missing`). Còn lại đều nhạt.
7. Máy không thể biết thì nói không biết. Không biến im lặng thành `Missing` hay thành đường thẳng trên biểu đồ.
8. Bấm đúp tính là một lần: cú thứ hai vào đúng chỗ đó trong nửa giây bị bỏ, dù dưới ngón đã hiện ra nút khác. Trừ nút − và +.
9. Câu báo ngắn không bao giờ cản việc: lúc nhập nó đứng trên hàng nút, chạm xuyên qua được, và mất ở lần chạm kế tiếp.

## 4. Những lựa chọn dễ bị hỏi

| Chọn | Đã cân nhắc | Vì sao |
|---|---|---|
| Chạm mã trên vòng tay | Nút `Confirm identity` như wireframe, quét mã vạch | Nút xác nhận bấm được mà không cần nhìn, tức vẫn có thể nhầm. Quét thì nhanh hơn, nhưng không ai nói khoa có máy quét (giả định, cần hỏi) |
| Chọn tên + PIN 4 số | Mã nhân viên + mật khẩu như wireframe | Nhận ra dễ hơn nhớ lại. Bàn phím chữ quá nhỏ cho găng. **PIN là mô phỏng**, bệnh viện phải duyệt cách đăng nhập thật |
| Bàn phím số riêng | Bàn phím của máy | Bàn phím của máy che nửa màn, phím nhỏ, chờ nhấc tay mới ăn |
| Tự sang ô khi không thể gõ thêm số hợp lệ | Tự sang sau 2 chữ số | 74 thì sang ngay, 29 thì chờ vì có thể là 290. Đoán theo độ dài sẽ sai. Đổi lại phải lo thói quen: ai bấm thêm `Next field` thì app đứng yên và nói ô đã mở, bấm lần nữa mới bỏ trống ô. `Delete` lùi về chữ số vừa gõ (E48, E49) |
| Từ chối số không thể có, nhận số bất thường | Hộp thoại hỏi lại khi vượt ngưỡng | 301 nhịp là gõ nhầm. 82 % có thể là thật. Hộp thoại nhiều quá thì ai cũng bấm bỏ qua |
| Bảng cả ca | Phần trăm hoàn thành, danh sách thiếu | Loan nói thẳng một con số hay danh sách không làm cô yên tâm (lượt 16) |
| Biểu đồ đứt ở chỗ không có số | Nối liền | Nối liền là bịa ra sự ổn định |
| Có số mới hơn của người khác thì dừng lại so sánh | Ghi đè, hoặc giữ bản gửi sau | Nháp cũ không thể gửi nhầm. Có thể bỏ, hoặc giữ như một lần đo sớm hơn |

### Nguyên lý nào, thấy ở đâu

| Nguyên lý | Chỉ vào |
|---|---|
| Ràng buộc bắt buộc (forcing function, Norman) | 03: không chạm đúng mã vòng tay thì không có màn nhập |
| Hiển thị trạng thái, phản hồi (Norman) | 06: Draft → On T-03 → Shared. 04: "3 of 6", "Draft saved" |
| Khoảng cách đánh giá (gulf of evaluation, Norman) | 05: "Was 47 at 21:54 (+27)" |
| Trượt tay khác hiểu sai (slip, mistake) | 11: `Typing slip` khác `Wrong patient`, mỗi loại một form |
| Dễ quay lại (Shneiderman) | 06: Undo 5 giây, Edit cho tới khi được chia sẻ |
| Tổng quan trước, chi tiết khi cần (Shneiderman) | 12: bảng cả ca → chạm một ô → mở bản ghi |
| Nhận ra dễ hơn nhớ lại | 01: chọn tên. 04: "Last 47 at 21:54" dưới từng ô |
| Fitts | 04: phím to, `Review` nằm sát bàn phím, đổi được bên tay |
| Gestalt, gần nhau thì thuộc về nhau | 04: nhãn, ô, số cũ thành một cụm. 09: hai lần đo cạnh nhau |

## 5. Khi chuyện không như ý

| Tình huống | App làm gì | Test |
|---|---|---|
| Đọc nhầm vòng tay | Nói mã đó là ai, giường nào, có nút mở đúng giường. Chưa ghi gì | E01 |
| Vòng tay không khớp mã nào | Dừng, không cho ghi, bảo hỏi lại | E01 |
| Bị gọi đi giữa chừng | `Save draft & lock` một chạm. Quên bấm thì 2 phút sau tự khoá, có báo trước 20 giây, nháp còn nguyên | F2.1, E03 |
| Tắt app, tải lại, hết pin giữa một con số | Còn đủ từng chữ số | F2.2 |
| Nháp để quá 15 phút | Hỏi giờ đo còn đúng không, hay đo lại | E15 |
| Người làm nháp vắng mặt | Người khác không thấy số trong nháp, tự kiểm vòng tay, đo lại, ghi dưới tên mình. Chủ nháp quay lại thì được báo có số mới hơn | E11, E12 |
| Hai người cùng ghi một giường | Giữ cả hai, đúng thứ tự giờ đo | E18 |
| Mất Wi-Fi | Nút đổi thành `Save on this tablet`. Ghi rõ chưa ai khác thấy | F3.1 |
| Wi-Fi chập chờn | Thử lại, hết giờ thì xếp hàng, gửi lại cùng mã nên không sinh bản đôi | E19 |
| Bác sĩ xem trên máy khác lúc máy kia mất mạng | Hiện `Unknown`, không hiện `Missing`, không bịa số | F3.2 |
| Bệnh nhân đổi giường khi còn nháp | Nháp đi theo bệnh nhân, có báo | E14 |
| Bệnh nhân ra viện khi số còn chờ gửi | Giữ lại, điều dưỡng trưởng quyết định | E13 |
| Gõ nhầm chữ số, nhầm giờ, nhầm bệnh nhân | Ba loại lý do, ba dạng form. Duyệt xong bản gốc vẫn còn, có gạch dấu | F5.1, F5.2, E20, E21 |
| Pin 14 %, 4 % | Nhắc sạc sau giường này. Còn 5 % trở xuống thì bảo ghi giấy | E16 |
| Bộ nhớ đầy hoặc bị chặn | Nói rõ, bảo dùng giấy, không treo | E23, E36 |
| Đang nói chuyện thì app sắp tự khoá | Báo trước 20 giây. Chạm đâu cũng giữ được phiên, và cú chạm đó không bấm nhầm nút nào | E04, E38 |
| Xoay máy giữa lúc gõ | Vẫn đúng ô, đúng chữ số | E41 |
| Quen tay bấm `Next field` hoặc Enter sau mỗi số | Không nhảy mất ô nào | E48, E49 |
| Gõ sai chữ số cuối, app đã sang ô kế | `Delete` lùi về đúng chữ số đó | E49 |
| Bấm đúp vào một nút | Tính là một lần | E47 |
| Tablet khựng lại giữa lúc gõ | Không mất và không nhân đôi chữ số nào. Chạm khi màn mới chưa hiện thì bỏ qua | E51, E52 |
| App gặp lỗi không lường trước | Về màn đầu kèm một câu báo, số đã gõ còn nguyên. Dữ liệu lưu bị hỏng thì dựng lại dữ liệu demo | E24, E45 |

## 6. Từ wireframe sang prototype

Giữ bố cục của nhóm. Chỉ sửa chỗ sai và thêm chỗ thiếu.

| Màn | Giữ | Đổi hoặc thêm |
|---|---|---|
| 01 Sign in | Một thẻ ở giữa | Mã nhân viên + mật khẩu → chọn tên + PIN |
| 02 Ward | Lưới 4 × 3 | Bỏ cột Bay. Thêm lọc `My beds`, dòng nhắc nháp. Ẩn mã bệnh nhân với điều dưỡng để không lộ đáp án của bước vòng tay |
| 03 Bed | Thẻ lớn bên trái, `Latest values` bên phải | `Confirm identity` → chạm mã khớp, thêm `None of these` |
| 04 Record | Nhãn trên ô, "3 of 6", bàn phím bên phải | Phím "." → `Not obtained` (app tự đặt dấu chấm cho nhiệt độ). Thêm chỉnh giờ − / +, số lần trước, đổi bên bàn phím |
| 05 Review | Lưới 3 × 2, Back trái, Submit phải | Thêm số cũ, chênh lệch, ghi chú tuỳ chọn |
| 06 Status | Ba bước | Bỏ bảng sự kiện. Thêm hàng số chép giấy, Undo, Edit, giường tiếp theo |
| 07 Drafts & sync | Hai cột | Thêm yêu cầu sửa của tôi |
| 08 Alerts | Bảng | Thêm lọc `Open`, ghi rõ ngưỡng |
| 09 Observation | Hai thẻ và mũi tên | Giữ nguyên |
| 10 History | Chọn chỉ số và khoảng giờ | Thêm `All`, `Chart / Table` |
| 11 Correction | Hai thẻ, lý do, dòng 1-2-3 | Thêm bàn phím số, lý do quyết định form |
| 12 Ward review | Thẻ tròn góc và khung bên phải | Thêm bảng cả ca. `Mark followed up` → `Ask Huong` |
| 13 Export | Cột chọn bên trái | Xem trước đúng bản in. Bỏ chữ "Approved ward chart" vì chưa ai duyệt |
| 14 Diagnostics | Giữ | Bỏ nút Ticket |
| Mới | | So sánh khi có số mới hơn, và trang duyệt sửa (Corrections) |

Tab `Record` bị bỏ: ghi số luôn bắt đầu từ một giường, nên một tab riêng không biết đang ghi cho ai.

## 7. Giao diện

- Nền trắng, khung xám xanh nhạt, thẻ bo góc, viền mảnh: lấy từ wireframe của nhóm, làm mềm lại.
- Một font, Be Vietnam Pro, vì chữ số rõ và có dấu tiếng Việt khi cần. Lưu trong app nên offline vẫn đúng.
- Màu xanh đậm chỉ cho nút chính và lựa chọn hiện tại. Mọi chữ đạt tương phản ít nhất 4,5 ở cả giao diện sáng và tối, đo trên từng màn (L8, L9).
- Khoảng cách theo thang 4, 8, 12, 16, 20, 24. Bóng đổ chỉ cho thứ nổi lên (menu, hộp thoại).
- Mẫu đầy đủ ở `app/design-system.html`. Trang này vẽ bằng chính code của app nên không thể lệch với app.

## 8. Nhóm làm bằng cách nào

Trả lời thẳng khi thầy hỏi dùng AI gì:

1. NotebookLM đọc tài liệu của nhóm để tìm chỗ thiếu và mâu thuẫn. ChatGPT phản biện đề xuất. Claude Code viết code và test.
2. **Nhóm quyết:** dùng nhật ký 20 lượt làm căn cứ chính, tách riêng buổi đóng vai. Lưu từng ô. Chỉ tự sang ô khi chắc chắn. `Not obtained` phải có lý do và không tính là đủ. Tách "đã lưu" với "đã chia sẻ". Người tiếp quản phải đo lại dưới tên mình. PIN số, ghi rõ là mô phỏng. Ngưỡng chỉ là minh hoạ. Bám wireframe, giao diện mềm và nghiêm túc.
3. Bản đầu bị nhóm trả lại vì vuông, chật, font xấu. Bản hiện tại sửa theo góp ý đó.
4. AI tự test và tự tìm ra lỗi của chính nó, danh sách ở `test-report.md`. Test máy **không thay** được người dùng thật.

## 9. Câu dễ bị hỏi

| Hỏi | Trả lời ngắn |
|---|---|
| Có dưới 10 giây không? | Chưa đo người thật. Theo KLM thì từ lúc mở form đến Submit khoảng 7,9 giây **nếu không tính lúc đọc monitor**. Tính cả tìm giường, đọc sáu số và kiểm tra thì khoảng 21 đến 23 giây. 10 giây là mong muốn của chị Hương, cần thống nhất lại cách đo |
| Sao không bỏ giấy? | Anh Khôi và anh Long đều nói quy định vẫn bắt ghi giấy (lượt 7, 8). App chỉ giúp chép nhanh và đối chiếu |
| Ai cho phép duyệt sửa? | Chưa ai trả lời (lượt 18). Prototype giả định là điều dưỡng trưởng |
| Báo động giả thì sao? | Không âm thanh, không hộp thoại, chỉ một con số trên tab. Ngưỡng là số minh hoạ, khoa phải duyệt |
| Có mạng và mất mạng khác nhau ở đâu trên giao diện? | Nhãn trên thanh đầu đổi từ `Online` sang `Offline, 1 waiting`. Nút `Submit observation` đổi thành `Save on this tablet`. Bước ba ở màn 06 chờ. Có mạng lại thì tự chuyển sang `Shared` |
| Làm sao biết mình đang ở đâu? | Tab hiện tại có gạch chân, Back ghi rõ về đâu, mọi màn của một bệnh nhân đều có dải tên với số giường ở cùng một chỗ |
| Xong rồi đưa máy cho người khác thì sao? | Chạm `Lock`. Người sau chọn tên mình, không thấy nháp của người trước, chỉ thấy là có nháp và của ai |
| Mất mạng mà bác sĩ cần số ngay? | App nói rõ là chưa ai thấy số này và bảo báo trực tiếp bác sĩ. Không hứa điều nó không làm được |
| Hai tablet có đồng bộ thật không? | Không. Không có server. T-01 và T-03 đóng vai trên cùng một máy |
| Người không quen tablet như anh Long thì sao? | Không phải gõ chữ, phím to, mỗi màn một việc, Back luôn cùng chỗ. Chưa thử với người lớn tuổi thật |
