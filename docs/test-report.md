# Báo cáo kiểm tra

Dành cho cả nhóm, dùng cho phần Evaluation của report. Chạy ngày 22-12-2026 trên laptop Linux.

**Đây là functional testing:** máy bấm app như một ngón tay rồi so kết quả với điều mong đợi. **Không phải user testing.** Chưa có người nào dùng thử, nên chưa có con số nào về thời gian, tỉ lệ đúng hay độ dễ dùng của người thật.

## 1. Kết quả

<!-- results:start -->
| Bộ test | Chrome 151 | Safari (WebKit 18.5) | Safari (WebKit 15.4) | Firefox 139 |
| --- | --- | --- | --- | --- |
| Bảy luồng chính (`flows`) | 13/13 đạt | 13/13 đạt | 13/13 đạt | 13/13 đạt |
| Tình huống lỗi (`edge`) | 52/52 đạt | 49/52 đạt, 3 không chạy được | 44/52 đạt, 8 không chạy được | 47/52 đạt, **2 hỏng**, 3 không chạy được |
| Kịch bản demo 7 phút (`demo`) | 8/8 đạt | 8/8 đạt | 0/8 đạt, 8 không chạy được | 6/8 đạt, **2 hỏng** |
| Để app mở lâu (`clock`) | 3/3 đạt | 3/3 đạt | 2/3 đạt, 1 không chạy được | 3/3 đạt |
| Bố cục và tương phản (`layout`) | 13/13 đạt | 12/13 đạt, **1 hỏng** | 12/13 đạt, **1 hỏng** | 13/13 đạt |
| Bấm loạn (`random`) | 5/5 đạt | 5/5 đạt | 5/5 đạt | 5/5 đạt |
| Cài đặt, offline, mở từ thư mục (`pwa`) | 9/9 đạt | 9/9 đạt | không chạy | 9/9 đạt |

Cộng lại: **374 lượt đạt, 6 lượt hỏng, 23 lượt không chạy được** trên trình duyệt đó.
<!-- results:end -->

"Safari (WebKit 18.5)" là lõi của Safari trên iPadOS 18, "WebKit 15.4" là lõi của iPadOS 15, cả hai chạy trên Linux. Cùng lõi nhưng **không phải iPad thật**, xem phần 4.

Mỗi bộ kiểm tra gì:

- **Bảy luồng chính:** đúng bảy user flow của Assignment 2, từ đăng nhập đến in. Một giường mất 18 lần chạm, trong đó 14 là chữ số.
- **Tình huống lỗi:** nhầm vòng tay, sai PIN, tự khoá, chạm đôi, phím nảy, mất Wi-Fi, bộ nhớ đầy, đổi giường, ra viện, mở hai tab, xoay máy giữa chừng, bấm đúp, quen tay bấm Next hay Enter sau mỗi số, tablet khựng lại giữa lúc gõ, cố tình làm hỏng một màn.
- **Kịch bản demo:** bấm đúng từng nút trong README, tám lượt: ngón tay ở cỡ tablet, chuột ở cỡ laptop (cả máy chiếu cũ 1280 × 720, cả chạy từ thư mục không có mạng), một lượt bấm nhanh nửa giây một lần, và một lượt nút nào cũng bấm đúp, số thì gõ bằng bàn phím laptop.
- **Để app mở lâu:** vẽ 41 trạng thái màn hình ở mọi giờ trong 27 tiếng sau, và để yên 3 tiếng.
- **Bố cục:** 41 trạng thái × 30 cỡ màn và cửa sổ. Tìm chữ bị cắt, chữ hoặc nút chồng nhau, nút quá nhỏ, nút chính rớt khỏi màn, tương phản dưới 4,5. Chạm thật vào giữa từng nút, từng phím, từng dòng bảng xem có ăn không.
- **Bấm loạn:** mỗi lượt 1.200 lần chạm ngẫu nhiên cho từng vai. Tìm lỗi ẩn, trang trắng, chữ lạ, bản ghi bị mất hay bị đổi, IT thấy tên bệnh nhân.
- **Cài đặt:** tắt hẳn server rồi mở lại, cập nhật bản mới, đặt trong thư mục con như GitHub Pages, mở qua http thường, mở ngay trong file ZIP.

Máy bấm như người: cái gì nằm dưới ngón thì bấm trúng cái đó. Nút bị che hoặc bị câu báo đè lên thì tính là hỏng, không đứng chờ.

## 2. So với kế hoạch của nhóm

Sáu test case dành cho developer trong Assignment 3, phần Evaluation:

| Test case | Mong đợi | Kết quả |
|---|---|---|
| Submit khi offline | Hiện Pending sync, tắt mở lại vẫn còn | Đạt (F3.1) |
| Có mạng lại | Gửi một lần, cùng mã | Đạt (F3.1, E19) |
| Hai điều dưỡng ghi cùng một giường | Giữ cả hai | Đạt (E18) |
| Người khác đăng nhập | Không thấy nháp của người trước | Đạt (F2.1) |
| Bác sĩ hoặc IT đăng nhập | Không có nút sửa, IT không thấy dữ liệu bệnh nhân | Đạt (F6.1, E17) |
| Duyệt một yêu cầu sửa | Giá trị gốc vẫn còn | Đạt (F5.1) |

Mười kịch bản UT01 đến UT10 trong Assignment 1:

| | Máy đã kiểm | Còn cần người thật |
|---|---|---|
| UT01 Ghi một giường | F1.1 | Thời gian, tỉ lệ đúng |
| UT02 Găng và gel | E05, E06, E07, E29, E47, E52: chạm nảy, chạm đôi, ngón trượt, giữ lâu | **Toàn bộ phần găng thật, gel thật** |
| UT03 Phòng tối, tắt tiếng | L9: tương phản giao diện tối. App không có âm thanh | Có nhận ra cảnh báo trong phòng tối không |
| UT04 Phiếu giấy và chỗ sửa | F5.1, F7.2 | In thật, so với phiếu thật |
| UT05 Bị ngắt rồi quay lại | F2.1, F2.2, E03 | Có tìm thấy nháp trong 5 giây không |
| UT06 Giường 5 và 6, đổi giường | E01, E14 | Có ai vẫn nhầm không |
| UT07 Số đáng ngờ, đo lại | F4.1 | Có hiểu cặp số không |
| UT08 Tìm chỗ thiếu trong 12 giường | F7.1 | Có tìm đủ trong 10 giây không |
| UT09 Mất mạng | F3.1, F3.2, E19 | Có hiểu "On T-03" khác "Shared" không |
| UT10 Dễ học | Không kiểm bằng máy được | **Toàn bộ** |

## 3. Lỗi tìm thấy và đã sửa

Test không chỉ để ghi "đạt". Đây là lỗi thật của prototype mà test tìm ra, và cách sửa.

| # | Lỗi | Sửa thế nào | Test giữ lại |
|---|---|---|---|
| 1 | Bấm `Not obtained` thì tự chọn luôn một lý do. Giữ lâu số PIN cuối thì mở luôn một giường. Do phím ăn lúc chạm xuống, còn lúc nhấc lên lại bấm trúng nút vừa hiện ra | Lần nhấc của một phím không được tính cho nút khác | E29 |
| 2 | Đồng nghiệp đã ghi số mới hơn, nhưng chỉ báo sau khi kiểm vòng tay lại, nên vẫn có thể gửi nháp cũ | Resume, Review và Submit đều dẫn tới màn so sánh trước | E11, E12 |
| 3 | Bỏ nháp ở hai màn không hỏi lại | Chỗ nào cũng hỏi, giữ nháp là nút đậm | E32 |
| 4 | Bảng lịch sử cuộn ngang cắt đôi con số: 13:07 thành "3:07" | Chỉ hiện cột nguyên, 12 giờ vừa đúng một màn | E33 |
| 5 | Bàn phím chuyển sang trái thì `Submit` nằm đúng chỗ `Review` | Lật cả hàng nút theo bàn phím | L6 |
| 6 | App mở qua đêm, từ 07:00 đến 14:45 hôm sau Ward review không vẽ được, bản in có chữ "NaN" | Luôn lấy ca tối gần nhất đã bắt đầu | C2 |
| 7 | Bấm Back của máy sau khi gửi thì gặp trang chết | Về danh sách giường kèm một câu báo | E30 |
| 8 | Mở app ở hai tab thì hai bên ghi đè nhau liên tục | Chỉ tab đang dùng mới ghi, tab kia đọc theo | E31 |
| 9 | Trong tích tắc đổi màn, nút của màn cũ vẫn bấm được và gây lỗi ẩn | Bỏ qua mọi chạm cho tới khi màn mới hiện xong | R1 đến R5 |
| 10 | Gõ địa chỉ của màn không thuộc vai mình thì có lỗi ẩn | Về màn chính của vai đó | E17 |
| 11 | Đang đóng vai IT mà dòng báo của người thuyết trình có tên bệnh nhân | Dòng báo chỉ ghi số giường | R4 |
| 12 | Màn thấp (laptop 1366 × 768, hoặc phóng 150 %): nút gửi rớt dưới mép | Hàng nút cuối luôn dính đáy, khoảng cách tự thu gọn | L4, L7 |
| 13 | Cầm dọc: chữ đè nhau, phải cuộn ngang | Xếp một cột | L5 |
| 14 | Mở bằng điện thoại thì vỡ giao diện | Một câu nhắc dùng tablet | E34 |
| 15 | Câu báo ngắn che nút `Review & submit` khoảng 4 giây | Câu báo đứng trên hàng nút, chạm xuyên qua được, mất ở lần chạm kế tiếp | E37, L10 |
| 16 | Trên lõi Safari, chạm vào một dòng của bảng, hoặc chạm ra ngoài menu, thì không có gì xảy ra | Dòng bảng và nền menu đều nhận chạm. Menu có thêm nút đóng | E40, E43, L11 |
| 17 | Gõ ngay sau khi chạm mã vòng tay thì mất chữ số đầu: 118 thành 18 | Chỉ bỏ qua cú chạm rơi đúng chỗ vừa chạm. Phím ở xa thì nhận ngay | E39 |
| 18 | Chạm để giữ phiên khi app sắp tự khoá thì có thể trúng luôn một nút | Cú chạm đó chỉ để giữ phiên | E38 |
| 19 | Số đồng nghiệp vừa ghi đang hiện, rớt Wi-Fi thì biến mất | Giờ gửi không bao giờ nằm ở tương lai | E42 |
| 20 | Reset dữ liệu demo thì tự khoá đã tắt lại bật lên | Reset giữ lựa chọn đó | E26 |
| 21 | Máy chiếu cũ, tablet đặt chữ to, laptop 1366 × 768 phóng 125 %: chữ chồng nhau, mã vòng tay ở dải xám bị cắt | Xếp lại cho màn thấp. Nhỏ hơn cỡ tablet thì thu nhỏ cả trang | L7, L12, L13, E46 |
| 22 | **Số rơi nhầm ô.** App tự sang ô kế, ai quen tay bấm thêm `Next field` hay Enter thì bị nhảy mất một ô: gõ 118, 76, 74 ra Systolic 118, Heart rate 76, SpO₂ 74 | Next ngay sau khi app tự sang thì không nhảy nữa, chỉ báo ô đã mở. Muốn bỏ trống thì bấm lần nữa | E48, E49 |
| 23 | Bấm đúp vào một lý do `Not obtained` thì gõ luôn một chữ số vào ô kế. Bấm đúp phím `Not obtained` thì tự chọn một lý do | Cú thứ hai vào cùng chỗ trong nửa giây không tính | E47 |
| 24 | Bấm đúp vào nút bật tắt (Wi-Fi, `Why?`, ghi chú, đổi màu) thì bật rồi tắt lại, nhìn như nút hỏng | Như trên. Đã so bấm một lần với bấm đúp ở 220 nút | E47, D8 |
| 25 | Gõ sai chữ số cuối thì app đã sang ô kế, `Delete` không làm gì | `Delete` lùi về chữ số vừa gõ | E49 |
| 26 | Bàn phím laptop: bấm Enter ngay sau PIN thì báo sai PIN, giữ phím hơi lâu thì ra hai số, Enter sau mỗi số xoá mất số vừa gõ | PIN chốt ngay ở chữ số thứ tư, bỏ phím lặp, Enter và dấu cách nghĩa là ô kế | E48, D8 |
| 27 | **Chữ số bị nhân đôi.** Tablet khựng khoảng 0,2 giây mà gõ nhanh thì một phím có thể tính hai lần: gõ 118, 76, 74 ra 118, 77, 67, 4. App chỉ nhớ được một lần nhấc tay, mà lúc khựng thì nhiều lần nhấc tay tới muộn cùng lúc | Nhớ riêng từng cú chạm, lần nhấc tay nào cũng khớp với cú chạm của nó | E51, E52 |
| 28 | Cũng lúc tablet khựng: bấm đúp thành hai lần bấm, và bấm nhanh có thể trúng `Submit` của màn chưa kịp nhìn thấy | Đo theo lúc ngón chạm kính, không theo lúc máy xử lý xong. Màn mới hiện ra rồi mới tính 0,42 giây chờ | E51 |

Lỗi 15, 16, 17 chỉ lộ ra khi cho máy chạm thật và không chờ. Test bản đầu kiên nhẫn hơn người thật: nó đợi nút trống rồi mới bấm nên không thấy gì.

Lỗi 22 đến 26 còn đáng nhớ hơn: hơn 90 bài test đều đạt mà lỗi vẫn nằm đó, vì test nào cũng bấm **đúng cách**. Chỉ khi cho máy bắt chước thói quen của người (bấm đúp, bấm thêm Next, Enter sau mỗi số) mới thấy. Đây cũng là lý do vẫn phải cho người thật dùng thử.

Lỗi 27 và 28 chỉ lộ ra khi cố tình cho trang chạy chậm. Giả lập máy chậm hơn laptop này 6 lần thì một phím mất khoảng 46 ms, nên bình thường không gặp, chỉ gặp khi tablet khựng lại.

Ngoài ra đã chặn trước mấy thứ chưa xảy ra nhưng dễ gặp: Chrome tự dịch trang sang tiếng Việt (E35), iPad phóng to khi chạm đôi, mở app ngay trong file ZIP (P9), trình duyệt ghi sai thời điểm chạm (E52). Lỡ có lỗi không lường trước thì app về màn đầu, số đã gõ còn nguyên (E45).

## 4. Chưa kiểm tra được

- **iPad và Android tablet thật.** Chưa thử thanh trạng thái, cử chỉ vuốt của hệ thống, độ nhạy cảm ứng, chế độ cửa sổ của iPadOS 26, việc iPadOS tự dọn bộ nhớ.
- **Găng, gel, màn hình ướt.** Máy chỉ giả lập được chạm nảy và ngón trượt.
- **In từ app đã cài trên iPad.** Trên máy tính đã kiểm hộp thoại in và bố cục bản in.
- **Người dùng thật,** kể cả VoiceOver.
- Các con số KLM trong `assignment-updates.md` là dự đoán.

Việc nên làm sớm nhất: cài lên đúng chiếc iPad sẽ demo, đi hết kịch bản trong README một lượt.

## 5. Phiếu đo với người thật

Khoảng 20 phút một người, 3 đến 5 người. Ghi mã P1, P2, không ghi tên thật. Trước mỗi người: `Demo → Reset all demo data`, *Lock after no touch → Never*. Dải xám đóng vai monitor đầu giường. `Demo → Last entry, real time` cho sẵn thời gian từ lúc mở form đến Submit.

| Bài | Làm gì | Ghi lại | Mốc của nhóm |
|---|---|---|---|
| A | *Touch test with gloves*: tay trần, găng, găng dính gel, mỗi kiểu 3 lượt, trên cả hai bàn phím | Chép bảng kết quả của trang | Ít nhất 95 % chạm trúng |
| B | Huong ghi Bed 05, ba lần | Giây, số sai, có cần giúp không, có chọn nhầm mã vòng tay không | Ít nhất 95 % đúng, không nhầm bệnh nhân |
| C | Gõ ba ô, người đo gọi đi, khoá máy, một phút sau quay lại | Giây để tìm lại nháp, có gõ lại từ đầu không | Trong 5 giây |
| D | Cảnh 5, vai Loan: "Ca này còn thiếu gì?" | Giây, tìm được mấy trên 3 chỗ (Bed 06, 10, 02) | Trong 10 giây |
| E | Hỏi: dễ hay khó từ 1 đến 5, chỗ nào khó hiểu nhất | Điểm, nguyên văn câu trả lời | Từ 4 trở lên |

| Mã | Tay | B: giây (3 lần) | B: số sai | C: giây | C: gõ lại? | D: giây | D: tìm được | E: điểm | Khó hiểu ở đâu |
|---|---|---|---|---|---|---|---|---|---|
| P1 | | | | | | | | | |
| P2 | | | | | | | | | |
| P3 | | | | | | | | | |
| P4 | | | | | | | | | |
| P5 | | | | | | | | | |

## 6. Danh sách đầy đủ

<!-- tests:start -->
### Bảy luồng chính (`tests/flows.mjs`)

|  | Test | Chrome 151 | Safari (WebKit 18.5) | Safari (WebKit 15.4) | Firefox 139 |
| --- | --- | --- | --- | --- | --- |
| F1.1 | Routine: sign in, wristband, 14 digits, review, submit, shared | đạt | đạt | đạt | đạt |
| F1.2 | Routine: a physician on another tablet sees it after sharing | đạt | đạt | đạt | đạt |
| F2.1 | Interrupted: Save draft and lock, colleague cannot see values, author resumes | đạt | đạt | đạt | đạt |
| F2.2 | Interrupted: the page is closed in the middle of a number | đạt | đạt | đạt | đạt |
| F3.1 | Offline: saved on the tablet, edited, sent once with the same ID | đạt | đạt | đạt | đạt |
| F3.2 | Offline: another tablet says Unknown, not Missing, and shows no value | đạt | đạt | đạt | đạt |
| F4.1 | Abnormal: 82 % is accepted, flagged in the page, measured again and linked | đạt | đạt | đạt | đạt |
| F4.2 | Abnormal: a flagged value in a normal round needs no extra tap | đạt | đạt | đạt | đạt |
| F5.1 | Correction: request, approve, original kept, visible on the print | đạt | đạt | đạt | đạt |
| F5.2 | Correction: declined with a reason the nurse can read | đạt | đạt | đạt | đạt |
| F6.1 | History: trends, gap, exact values; a physician has nothing to edit with | đạt | đạt | đạt | đạt |
| F7.1 | Ward review: whole shift, gaps, ask a nurse, read the answer | đạt | đạt | đạt | đạt |
| F7.2 | Export: gaps, repeats and corrections are printed, Print opens the print dialog | đạt | đạt | đạt | đạt |

### Tình huống lỗi (`tests/edge.mjs`)

|  | Test | Chrome 151 | Safari (WebKit 18.5) | Safari (WebKit 15.4) | Firefox 139 |
| --- | --- | --- | --- | --- | --- |
| E01 | Wrong wristband: nothing starts, the right bed is one tap away | đạt | đạt | đạt | đạt |
| E02 | Three wrong PINs: 30 s wait, keys do nothing, then it works again | đạt | đạt | không chạy được | đạt |
| E03 | Auto-lock: warns 20 s before, typing keeps it open, the draft survives | đạt | đạt | không chạy được | đạt |
| E04 | Auto-lock: a touch during the warning keeps the session | đạt | đạt | không chạy được | đạt |
| E05 | Double tap: the second touch never reaches the next screen | đạt | đạt | đạt | đạt |
| E06 | Keypad: bounces are dropped, quick typing is not, a sliding finger counts | đạt | đạt | đạt | đạt |
| E07 | Keypad: no dead spot between the keys | đạt | đạt | đạt | đạt |
| E08 | Next field: 74 moves on, 29 waits, impossible numbers are refused | đạt | đạt | đạt | đạt |
| E09 | Undo within 5 s gives the draft back, the ID stays the same | đạt | đạt | đạt | đạt |
| E10 | Not obtained: needs a reason, counts as Incomplete, a colleague can fill it | đạt | đạt | đạt | đạt |
| E11 | Absent nurse: a newer reading stops the old draft before it can be sent | đạt | đạt | đạt | đạt |
| E12 | Absent nurse: somebody records between Review and Submit | đạt | đạt | đạt | đạt |
| E13 | Discharged while the reading waited: held, the head nurse decides | đạt | đạt | đạt | đạt |
| E14 | Two patients swap beds: the draft follows the patient | đạt | đạt | đạt | đạt |
| E15 | Old draft: asks whether the time is still right | đạt | đạt | đạt | đạt |
| E16 | Battery: 14 % asks for the charger, 4 % sends to paper, the draft stays | đạt | đạt | đạt | đạt |
| E17 | Roles: typed addresses lead home, IT never sees a patient | đạt | đạt | đạt | đạt |
| E18 | Two nurses record the same bed: both records stay | đạt | đạt | đạt | đạt |
| E19 | Weak Wi-Fi: tries time out, the reading waits, the ID stays | đạt | đạt | đạt | đạt |
| E20 | Correction of the patient: struck out here, copied there, both linked | đạt | đạt | đạt | đạt |
| E21 | Correction of the time | đạt | đạt | đạt | đạt |
| E22 | Clean the screen: nothing can be pressed for 20 s | đạt | đạt | không chạy được | đạt |
| E23 | Storage is full: the page says so and keeps working | đạt | đạt | đạt | đạt |
| E24 | Damaged storage: starts with clean demo data instead of a blank page | đạt | đạt | đạt | đạt |
| E25 | Colours: automatic night at 22:12, day at 08:00, fixed choice stays | đạt | đạt | đạt | đạt |
| E26 | Demo tools: hide and bring back, reset, every scene opens | đạt | đạt | đạt | đạt |
| E27 | Every screen has design notes, and Escape closes what is open | đạt | đạt | đạt | đạt |
| E28 | Keyboard only: sign in, open a bed, type, submit | đạt | đạt | đạt | đạt |
| E29 | A long press on a key does not press what appears under the finger | đạt | không chạy được | không chạy được | không chạy được |
| E30 | Back button of the tablet after Submit: no dead page | đạt | đạt | đạt | đạt |
| E31 | The app is open twice: both show the same, nothing runs in circles | đạt | đạt | đạt | đạt |
| E32 | Throwing a draft away is asked everywhere, and keeping it is the filled button | đạt | đạt | đạt | đạt |
| E33 | Table of one bed: no number is ever cut in half, whatever the width | đạt | đạt | đạt | đạt |
| E34 | Telephone or tiny window: one clear sentence, and the app is back when there is room | đạt | đạt | đạt | đạt |
| E35 | Browser translation is switched off: it would rewrite the page under the app | đạt | đạt | đạt | đạt |
| E36 | Browser that blocks storage: the app works and says that nothing is kept | đạt | đạt | đạt | đạt |
| E37 | A message never stands in the way of the next touch | đạt | đạt | đạt | đạt |
| E38 | Answering the lock warning presses nothing else, the next touch works again | đạt | đạt | không chạy được | đạt |
| E39 | The first digit typed right after the wristband check is not lost, the second landing of a double tap is | đạt | đạt | đạt | đạt |
| E40 | Menu behind the name: closes with its cross and by a touch beside it | đạt | đạt | đạt | đạt |
| E41 | Turning the tablet in the middle of a number: same field, same digits | đạt | đạt | đạt | đạt |
| E42 | Wi-Fi drops right after a colleague’s reading: what was seen does not vanish | đạt | đạt | đạt | đạt |
| E43 | Table rows answer a touch and the Enter key | đạt | đạt | đạt | đạt |
| E44 | Swiping with a finger scrolls what is long, also when it starts on a button or a row, and opens nothing | đạt | không chạy được | không chạy được | không chạy được |
| E45 | Something unforeseen breaks: back to the start page with what was typed, never a dead page | đạt | đạt | đạt | đạt |
| E46 | Small laptop with an enlarged display: the page gets smaller, keys and chart still answer under the pointer | đạt | đạt | đạt | đạt |
| E47 | Double click, mouse and finger: counts once, whatever appears under the finger. Only minus and plus count twice | đạt | đạt | đạt | **hỏng** |
| E48 | Habits at a laptop: Enter after the PIN, Enter or a space after every number, a key held down, other number rows | đạt | đạt | đạt | đạt |
| E49 | After the app has moved on by itself, Next field skips nothing and Delete goes back to the digit typed last | đạt | đạt | đạt | đạt |
| E50 | A talk without touching: with “Never” nothing locks, and the device is asked to keep its screen lit | đạt | đạt | đạt | **hỏng** |
| E51 | A tablet that hangs 0.6 s at every change: a double click still counts once, nothing is pressed on a screen nobody has seen yet, no digit is lost | đạt | không chạy được | không chạy được | không chạy được |
| E52 | Clicks that come late, in a bunch or not at all, and browsers with a strange clock: no digit is doubled, no touch is dead | đạt | đạt | đạt | đạt |

### Kịch bản demo 7 phút (`tests/demo.mjs`)

|  | Test | Chrome 151 | Safari (WebKit 18.5) | Safari (WebKit 15.4) | Firefox 139 |
| --- | --- | --- | --- | --- | --- |
| D1 | Demo script on an iPad in Safari, 1080 × 786 | đạt | đạt | không chạy được | đạt |
| D2 | Demo script as installed app, 1180 × 820 | đạt | đạt | không chạy được | đạt |
| D3 | Demo script on a small laptop with a mouse, 1366 × 650 | đạt | đạt | không chạy được | **hỏng** |
| D4 | Demo script on an Android tablet, 1280 × 752 | đạt | đạt | không chạy được | đạt |
| D5 | Demo script on a laptop at an old projector, browser bars showing, mouse, 1280 × 552 | đạt | đạt | không chạy được | **hỏng** |
| D6 | Demo script from the folder, without server and network, mouse, 1536 × 690 | đạt | đạt | không chạy được | đạt |
| D7 | Demo script by a fast presenter: half a second between two touches, never waiting for the app, 1180 × 820 | đạt | đạt | không chạy được | đạt |
| D8 | Demo script by somebody who double-clicks every button, types on the laptop keyboard and presses Enter after it, 1366 × 650 | đạt | đạt | không chạy được | đạt |

### Để app mở lâu (`tests/clock.mjs`)

|  | Test | Chrome 151 | Safari (WebKit 18.5) | Safari (WebKit 15.4) | Firefox 139 |
| --- | --- | --- | --- | --- | --- |
| C1 | Signing in, ward and recording, through the next day | đạt | đạt | đạt | đạt |
| C2 | Reading, correcting, reviewing and printing, through the next day | đạt | đạt | đạt | đạt |
| C3 | Three hours without a touch: nothing grows, nothing is lost, work goes on | đạt | đạt | không chạy được | đạt |

### Bố cục và tương phản (`tests/layout.mjs`)

|  | Test | Chrome 151 | Safari (WebKit 18.5) | Safari (WebKit 15.4) | Firefox 139 |
| --- | --- | --- | --- | --- | --- |
| L1 | Small Android tablet and iPad in Safari | đạt | đạt | đạt | đạt |
| L10 | A message on the recording screen covers no button and no key, both hands, all landscape sizes | đạt | đạt | đạt | đạt |
| L11 | Every button, key and row on every screen answers a real touch in its middle | đạt | đạt | đạt | đạt |
| L12 | Tablets set to larger text, small Android tablets with the bars of Chrome | đạt | đạt | đạt | đạt |
| L13 | Windows below the size of a tablet: the whole page is shown smaller, nothing is squeezed | đạt | **hỏng** | **hỏng** | đạt |
| L2 | iPad 10.9 and Android 10.1 | đạt | đạt | đạt | đạt |
| L3 | Android full screen, iPad Pro | đạt | đạt | đạt | đạt |
| L4 | Laptops and a desktop monitor | đạt | đạt | đạt | đạt |
| L5 | Tablets held upright | đạt | đạt | đạt | đạt |
| L6 | Submit never appears where Review was, both hands, all landscape sizes | đạt | đạt | đạt | đạt |
| L7 | Laptops with an enlarged display, old projectors, browser bars showing | đạt | đạt | đạt | đạt |
| L8 | Text contrast on every screen, day | đạt | đạt | đạt | đạt |
| L9 | Text contrast on every screen, night | đạt | đạt | đạt | đạt |

### Bấm loạn (`tests/random.mjs`)

|  | Test | Chrome 151 | Safari (WebKit 18.5) | Safari (WebKit 15.4) | Firefox 139 |
| --- | --- | --- | --- | --- | --- |
| R1 | A nurse taps at random | đạt | đạt | đạt | đạt |
| R2 | A physician taps at random | đạt | đạt | đạt | đạt |
| R3 | The head nurse taps at random | đạt | đạt | đạt | đạt |
| R4 | IT support taps at random | đạt | đạt | đạt | đạt |
| R5 | Everybody, changing tablets and scenes | đạt | đạt | đạt | đạt |

### Cài đặt, offline, mở từ thư mục (`tests/pwa.mjs`)

|  | Test | Chrome 151 | Safari (WebKit 18.5) | Firefox 139 |
| --- | --- | --- | --- | --- |
| P1 | Offline copy: the server is gone, the app still starts with the same data | đạt | đạt | đạt |
| P2 | Update: a new version waits, is offered in the demo panel, then replaces the old one | đạt | đạt | đạt |
| P3 | Hosts that redirect index.html to "/": still starts without network | đạt | đạt | đạt |
| P4 | Manifest, icons and file list are complete, the version was renewed after the last change | đạt | đạt | đạt |
| P5 | Opened from a folder without any server: works and remembers | đạt | đạt | đạt |
| P6 | Touch test page: counts right, wrong, double and missed touches | đạt | đạt | đạt |
| P7 | In a sub-folder of a host, as on GitHub Pages: installs its offline copy and starts without network | đạt | đạt | đạt |
| P8 | From a laptop over plain http, without a certificate: works, and says that the offline copy needs HTTPS | đạt | đạt | đạt |
| P9 | index.html opened inside a ZIP, without its folders: says what to do | đạt | đạt | đạt |

<!-- tests:end -->
