# Before / After Examples

## Example A — Report: báo cáo sự cố

**Before:**

> Dạ hôm qua API đặt hàng bị lỗi một lúc ạ, bọn em đã tiến hành kiểm tra thì có vẻ là do connection pool của DB bị đầy vì cái batch mới deploy tuần trước, bọn em đã restart server và giờ hệ thống chạy bình thường rồi ạ, bọn em sẽ sớm tìm cách xử lý triệt để để không bị lại nữa.

**After:**

> Chúng tôi xin lỗi vì sự cố đã ảnh hưởng đến quý công ty.
>
> API đặt hàng đã hoạt động lại bình thường. Đây là biện pháp tạm thời. Chúng tôi chưa xử lý nguyên nhân gốc.
>
> - Thời điểm xảy ra: ngày 2026/10/12, từ [cần xác nhận: giờ bắt đầu] đến [cần xác nhận: giờ kết thúc].
> - Hiện tượng: API đặt hàng trả về lỗi.
> - Nguyên nhân dự kiến: connection pool của DB bị đầy. Batch mới triển khai ngày [cần xác nhận: ngày triển khai] có khả năng giữ kết nối.
> - Biện pháp tạm thời: chúng tôi đã khởi động lại server.
>
> Chúng tôi sẽ báo cáo kết quả điều tra nguyên nhân gốc trước [cần xác nhận: ngày].

Changes:
- Rule 1: the current status comes first.
- Rule 11: "có vẻ là do" became "nguyên nhân dự kiến", "có khả năng". The guess stays a guess.
- Rule 6: "hôm qua", "một lúc", "tuần trước", "sớm" became a date or `[cần xác nhận]`. No value was invented.
- Rule 7: "tiến hành kiểm tra" was removed. The finding is stated directly.
- Rule 9: "deploy" became "triển khai" and is used the same way throughout.
- Rule 14: "dạ", "ạ", "bọn em" became "chúng tôi". There is one apology sentence only.
- Rule 15: the 4 facts became a bullet list.

## Example B — QA: câu hỏi xác nhận spec

**Before:**

> Anh ơi cho em hỏi màn hình đăng ký đơn hàng nếu khách nhập số lượng lớn quá thì báo lỗi gì, với lại có cần check tồn kho không hay để sau ạ, còn trường ghi chú thì tối đa bao nhiêu ký tự ạ?

**After:**

> Chúng tôi xin xác nhận 3 điểm về màn hình đăng ký đơn hàng:
>
> 1. Trường Số lượng: giới hạn trên là bao nhiêu? Nếu người dùng nhập vượt giới hạn, hệ thống hiển thị thông báo lỗi nào?
> 2. Nút Đăng ký: hệ thống có phải kiểm tra tồn kho khi đăng ký không?
> 3. Trường Ghi chú: số ký tự tối đa là bao nhiêu?

Changes:
- Rule 2: one compound question became 3 questions, one point each.
- Rule 13: each question names the exact field or button.
- Rule 10: "có cần check không hay để sau" became "có phải kiểm tra không". The answer is now yes or no.
- Rule 14: "anh ơi", "em", "ạ" were removed.
- Rule 17: the source gives no basis for proposed values, so the questions stay open. When the team has a basis, add it: "Chúng tôi đề xuất giới hạn 9.999. Đề xuất này có đúng không?"

## Example C — BD: mô tả chức năng

**Before:**

> Chức năng export cho phép người dùng có thể xuất dữ liệu một cách nhanh chóng ra các định dạng như CSV, v.v. và file sẽ được gửi qua mail khi xử lý xong, trường hợp dữ liệu lớn thì có thể sẽ mất thời gian hơn.

**After:**

> Người dùng có thể xuất dữ liệu ra file CSV và [cần xác nhận: các định dạng khác]. Khi xử lý xong, hệ thống gửi file qua email cho người dùng. Nếu dữ liệu lớn, thời gian xử lý có thể lâu hơn.

Changes:
- Rule 7: "cho phép người dùng có thể" became "người dùng có thể". "một cách nhanh chóng" was removed because the source gives no number.
- Rule 6: "CSV, v.v." hides the rest of the list. The source names only CSV, so the other formats became `[cần xác nhận]`. Do not add formats the source does not name.
- Rule 4: "file sẽ được gửi" became "hệ thống gửi file".
- Rule 11: "có thể sẽ mất thời gian hơn" keeps "có thể".

## Example D — Email/chat: báo trễ hạn

**Before:**

> Dạ anh ơi, task màn hình chi tiết bên em đang gặp chút khó khăn với API bên ngoài nên chắc sẽ hơi trễ một chút ạ, bọn em sẽ cố gắng hết sức để kịp ạ.

**After:**

> Màn hình chi tiết sẽ trễ hạn. Ngày hoàn thành mới: [cần xác nhận: ngày].
>
> - Lý do: API bên ngoài [cần xác nhận: vấn đề cụ thể, ví dụ chưa có tài liệu hoặc trả lỗi].
> - Đã hoàn thành: [cần xác nhận].
> - Chúng tôi cần quý công ty: [cần xác nhận: hỗ trợ cần thiết, ví dụ cung cấp tài liệu API] trước [cần xác nhận: ngày].

Changes:
- Rule 16: the delay is the first sentence, not hidden behind "chắc sẽ hơi trễ một chút".
- Rule 6: "chút khó khăn", "một chút" became `[cần xác nhận]`. The new date and the exact problem must be written by the person who knows them.
- Rule 19: done / next / request are explicit.
- Rule 8, 14: "cố gắng hết sức", "dạ", "ạ" were removed. Effort is not a date.
