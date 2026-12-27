# PulseCare ICU, prototype Hi-Fi

Nhóm BaKheo, IT4441E. App cho tablet 10 inch để ghi sinh hiệu ở một khoa ICU 12 giường.
HTML, CSS, JavaScript thuần. Không server, không framework. Toàn bộ bệnh nhân là giả, ngưỡng cảnh báo là số minh hoạ, không dùng cho lâm sàng.

| Thư mục | Để làm gì |
|---|---|
| `app/` | Bản chạy. Demo và đưa lên mạng chỉ cần thư mục này |
| `docs/design-decisions.md` | Vì sao thiết kế như vậy, truy về lượt phỏng vấn nào, tình huống lỗi, wireframe đổi gì |
| `docs/assignment-updates.md` | Chỗ cần sửa trong Assignment 1, 2, 3 để khớp prototype |
| `docs/test-report.md` | Kết quả test, lỗi đã tìm thấy và đã sửa, phần chưa kiểm tra được |
| `docs/screens/` | Ảnh từng màn, dùng cho report và slide |
| `tests/` | Test tự động. Không cần khi demo |

## 1. Mở trên laptop

Nhấp đúp `app/index.html`. Không cần mạng, không cần cài gì. Dữ liệu vẫn được nhớ khi tắt mở lại.

Nhận bản ZIP thì **giải nén cả thư mục ra trước** rồi mới mở. Khi chiếu nhớ bấm `F11` cho toàn màn hình.

Đăng nhập: chạm tên rồi gõ PIN.

| Người | Vai | PIN | Xem được |
|---|---|---|---|
| Huong | Điều dưỡng | 0017 | Ghi số đo, nháp, xin sửa |
| Long | Điều dưỡng | 0024 | Như Huong |
| Trung | Bác sĩ | 0008 | Xem và biểu đồ, không sửa được gì |
| Loan | Điều dưỡng trưởng | 0002 | Cả ca, duyệt sửa, in |
| Khoi | IT | 0011 | Thiết bị và hàng đợi, không thấy bệnh nhân |

Trên laptop gõ số bằng bàn phím cũng được. Bấm thêm Enter hay dấu cách sau mỗi số cũng không sao.

Dải xám dưới cùng là đồ của người thuyết trình, không thuộc sản phẩm: đổi tablet, tắt bật Wi-Fi giả lập, chỉnh giờ, `Why?` (vì sao màn này thiết kế như vậy), `Demo` (chọn cảnh, reset).

## 2. Cài lên iPad hoặc Android tablet

Trình duyệt chỉ cho cài app chạy offline từ địa chỉ HTTPS, nên phải đưa `app/` lên một chỗ có HTTPS trước.

Bản cũ nhất đã test là lõi Safari của iPadOS 15.4, chạy trên máy tính chứ không phải iPad thật. Đi mượn iPad thì xem *Settings → General → About* trước, thấp hơn 15.4 thì mượn máy khác. Android thì cần Chrome còn cập nhật được.

**Đưa lên mạng, chọn một cách:**

- **GitHub Pages.** Tạo repo mới, chọn **Public** (tài khoản miễn phí thì Pages chỉ chạy với repo Public, nên ai cũng xem được code), *Add file → Upload files*, kéo **những gì nằm trong `app/`** vào, commit. Vào *Settings → Pages → Deploy from a branch*, chọn `main` và `/ (root)`, Save. Vài phút sau có địa chỉ `https://<tên>.github.io/<repo>/`. [Hướng dẫn](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
- **Netlify Drop.** Nhanh hơn, không cần repo. **Đăng nhập trước**, rồi kéo cả thư mục `app/` vào [app.netlify.com/drop](https://app.netlify.com/drop). Chưa đăng nhập mà kéo vào thì trang bị khoá bằng mật khẩu tạm và sẽ bị xoá. [Hướng dẫn](https://docs.netlify.com/start/quickstarts/netlify-drop-quickstart/)

Đừng đưa `docs/` lên: trong đó có danh sách lỗi của các Assignment.

**Cài:**

- **iPad:** mở địa chỉ bằng Safari → nút Chia sẻ → *Thêm vào MH chính (Add to Home Screen)*. Nếu có công tắc *Open as Web App* thì để bật.
- **Android:** mở bằng Chrome → menu ⋮ → *Add to Home screen* hoặc *Install app*.

**Kiểm tra bản offline, làm ngay sau khi cài:**

1. Mở app **từ icon** khi còn mạng. App cài ra có bộ nhớ riêng, không chung với tab Safari.
2. `Demo` → kéo xuống *This device, not simulated* → chờ dòng *Offline copy: ready, works without internet*.
3. Bật chế độ máy bay, tắt hẳn app, mở lại từ icon. Phải vào được.

Sáng hôm trình bày nên mở lại một lần lúc có mạng, vì iPad có thể tự dọn dữ liệu của trang lâu không dùng.

## 3. Trước khi lên demo (2 phút)

- [ ] iPad: *Cài đặt → Màn hình & Độ sáng → Tự động khoá → Không bao giờ*, bật Không làm phiền, sạc đầy, để ngang.
- [ ] iPad chạy iPadOS 26: *Settings → Multitasking & Gestures → Full Screen Apps*. Để chế độ cửa sổ thì ba nút của cửa sổ có thể che góc trái app. [Hướng dẫn](https://support.apple.com/guide/ipad/change-multitasking-gestures-settings-ipad-ipad2q9j404h2/ipados)
- [ ] Mở app từ icon, toàn màn hình.
- [ ] `Demo` → `Reset all demo data` → chạm lần nữa để xác nhận.
- [ ] `Demo` → *Lock after no touch* → `Never`. Mặc định 2 phút không chạm là app tự khoá, đang nói mà bị khoá thì mất nhịp. Chọn `Never` thì app cũng xin máy đừng tắt màn hình, máy có chịu không thì xem dòng *Screen* cuối bảng `Demo`.
- [ ] Máy chiếu sáng yếu: chạm `Day colours` ở màn đăng nhập. Mặc định 22:12 là giao diện tối.
- [ ] Laptop dự phòng: đã nhấp đúp thử `app/index.html`, bấm `F11`. Chrome có cài extension đổi màu, dịch hay chặn quảng cáo thì mở bằng cửa sổ Khách.
- [ ] Laptop dự phòng thì mở bằng **Chrome hoặc Edge**, đừng dùng Firefox: bài test bấm đúp chuột (E47) trên Firefox lúc qua lúc trượt, các trình duyệt còn lại đều qua.
- [ ] iPad thì luôn để app **toàn màn hình**. Trên lõi Safari, cửa sổ nhỏ hơn 960 × 540 (Split View, Stage Manager) làm hàng nút cuối màn hình lệch lên khoảng 40 px và đè vào nội dung ở 5 màn (test L13). Toàn màn hình thì không bị.
- [ ] Muốn bấm `Print` trên iPad thì thử trước một lần. Kịch bản dưới đây không cần tới nút đó.
- [ ] Lúc tập, quay lại màn hình một lượt trọn kịch bản (iPad có sẵn *Ghi màn hình* trong Trung tâm điều khiển). Chỉ là phương án cuối nếu hôm đó mọi máy đều hỏng (quy định nộp bài không cho nộp video).

## 4. Kịch bản bảo vệ

Bảy phút là cả bài trình bày (Introduction, Implementation, Demo). Kịch bản, lời nói và phân công nằm ở `../huong-dan-nhom/huong-dan.pdf`, phần 10.2. Đường bấm cũ 7 phút chỉ có demo vẫn được `tests/demo.mjs` kiểm tra tự động.

## 5. Lỡ có trục trặc

| Chuyện gì | Làm gì |
|---|---|
| Bấm lạc, không biết đang ở đâu | `Demo` → chọn lại cảnh. Dữ liệu cảnh đó được dựng lại từ đầu |
| Màn hình khoá | Gõ lại PIN. Nháp vẫn còn |
| Sai PIN 3 lần, phải chờ 30 giây | Chọn cảnh khác trong `Demo`, hoặc chờ |
| Mất dải xám | Giữ ngón tay trên **đồng hồ** 1,5 giây, hoặc tắt hẳn app rồi mở lại |
| Màn hình đếm ngược từ 20 | Lỡ chạm `Clean the screen`. Chờ hết 20 giây, trên laptop thì bấm `Esc` |
| Gõ nhầm một chữ số mà app đã nhảy sang ô kế | Bấm `Delete`, app lùi về đúng chữ số vừa gõ |
| Hiện câu *Something went wrong* | App tự về màn đầu, số đã gõ còn nguyên. Làm tiếp, hoặc chọn lại cảnh trong `Demo` |
| Hiện câu *some of its files are missing* | Đang mở trong file ZIP. Giải nén cả thư mục ra rồi mở lại |
| Chữ trên máy chiếu quá nhỏ hoặc quá to | `Ctrl` và `+` hoặc `−` |
| iPad không vào được | Dùng laptop, nhấp đúp `app/index.html`. Kịch bản y hệt |
| Không máy nào chạy được | Chiếu video quay lúc tập, hoặc lật ảnh trong `docs/screens/` theo thứ tự số |
| Đã đưa bản mới lên mà iPad vẫn chạy bản cũ | `Demo` → `Load the new version`. Không thấy nút thì mở app lúc có mạng, chờ vài giây |

## 6. Cái gì giả lập, cái gì thật

| | Giả lập trong app | Thật |
|---|---|---|
| Mạng | Wi-Fi của khoa: nhãn Online/Offline, nút `Wi-Fi on/off` | *This device → Internet* là mạng của máy. Mất mạng thật không ảnh hưởng gì đến app |
| Thiết bị | T-01 và T-03 là hai tablet đóng vai trên cùng một máy | Hai máy khác nhau **không** thấy dữ liệu của nhau, vì không có server |
| Lưu | Hàng đợi, đồng bộ, hệ thống của khoa | Nháp và bản ghi lưu thật trong trình duyệt của máy đó |
| Giờ | Đồng hồ khoa bắt đầu 22:12, 12-12-2026, đứng yên khi tắt app | Tự khoá tính theo giờ thật |
| Pin | Mức pin và cảnh báo | |
| Đăng nhập | PIN 4 số là quyết định thiết kế cho nhanh khi đeo găng, **không phải** chính sách bảo mật bệnh viện đã duyệt | |
| In | Mẫu in là bản nháp, chưa bệnh viện nào duyệt | Nút `Print` mở hộp thoại in thật |

## 7. Đo thử với găng và gel

`Demo` → *Touch test with gloves*. Chọn tay trần, găng, hoặc găng dính gel, rồi gõ 14 chữ số hiện ra. Trang này đếm thời gian, chạm sai, chạm đôi, chạm trượt trên bàn phím PulseCare và trên bàn phím nhỏ thông thường, rồi cho chép kết quả sang bảng tính. Trang đang trống: **nhóm chưa đo ai**.

## 8. Nếu sửa code

1. Sửa trong `app/`.
2. Chạy `node tests/stamp.mjs`. Quên bước này thì tablet đã cài vẫn giữ bản cũ.
3. Chạy test: `npm install playwright-core` ở thư mục bất kỳ, trỏ biến `PW` tới `node_modules/playwright-core` của nó, rồi `node tests/flows.mjs`. Các bộ khác: `edge`, `demo`, `clock`, `layout`, `random`, `pwa`. Cần Google Chrome. Kết quả gom lại bằng `node tests/report.mjs`.

App cần cửa sổ rộng ít nhất 700 px và cao 400 px, nhỏ hơn cỡ tablet thì cả trang tự thu nhỏ. Mở bằng điện thoại sẽ chỉ thấy một dòng nhắc dùng tablet.

Font Be Vietnam Pro theo giấy phép OFL, bản quyền nằm trong `app/fonts/`.
