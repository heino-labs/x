# Example — Order Registration Screen (Vietnamese)

Design facts in this example are illustrative: field Số lượng is required, integer, 1–9,999; error E-011 for empty, E-012 for out of range.

## Test viewpoints

| ID | Đối tượng | Loại quan điểm | Quan điểm | Tham chiếu thiết kế |
|---|---|---|---|---|
| V-01 | Đăng ký đơn hàng – Số lượng | Kiểm tra nhập | Bắt buộc nhập | SCR-010 / F-03 |
| V-02 | Đăng ký đơn hàng – Số lượng | Kiểm tra nhập | Giá trị biên 1 và 9.999 | SCR-010 / F-03 |
| V-03 | Đăng ký đơn hàng – Số lượng | Kiểm tra nhập | Ký tự không phải số | SCR-010 / F-03 |
| V-04 | Đăng ký đơn hàng – nút Đăng ký | Cập nhật dữ liệu | Hai người cập nhật cùng lúc | SCR-010 / B-01 |

## Test cases

| No | Quan điểm | Mục (L) | Mục (M) | Mục (S) | Điều kiện tiền đề | Thao tác | Dữ liệu test | Kết quả mong đợi | Kết quả | Ngày | Người test | Bằng chứng | Ghi chú |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | V-01 | Đăng ký đơn hàng | Số lượng | Để trống | Đã đăng nhập bằng user01. Đang mở màn hình đăng ký. | 1. Để trống Số lượng. 2. Nhấn Đăng ký. | (trống) | Hiển thị lỗi E-011 "Vui lòng nhập Số lượng." Không đăng ký vào bảng orders. | | | | Ảnh màn hình | |
| 2 | V-02 | Đăng ký đơn hàng | Số lượng | Giá trị dưới biên | Như No.1 | 1. Nhập 0. 2. Nhấn Đăng ký. | 0 | Hiển thị lỗi E-012 "Số lượng phải từ 1 đến 9.999." | | | | Ảnh màn hình | |
| 3 | V-02 | Đăng ký đơn hàng | Số lượng | Giá trị biên dưới | Như No.1 | 1. Nhập 1. 2. Nhấn Đăng ký. | 1 | Đăng ký thành công. Bảng orders có 1 bản ghi quantity = 1. | | | | Ảnh màn hình, kết quả SQL | |
| 4 | V-02 | Đăng ký đơn hàng | Số lượng | Giá trị biên trên | Như No.1 | 1. Nhập 9999. 2. Nhấn Đăng ký. | 9999 | Đăng ký thành công. Bảng orders có 1 bản ghi quantity = 9999. | | | | Ảnh màn hình, kết quả SQL | |
| 5 | V-02 | Đăng ký đơn hàng | Số lượng | Giá trị trên biên | Như No.1 | 1. Nhập 10000. 2. Nhấn Đăng ký. | 10000 | Hiển thị lỗi E-012 "Số lượng phải từ 1 đến 9.999." | | | | Ảnh màn hình | |
| 6 | V-03 | Đăng ký đơn hàng | Số lượng | Số toàn góc | Như No.1 | 1. Nhập "５". 2. Nhấn Đăng ký. | ５ (toàn góc) | [cần xác nhận: thiết kế chưa quy định số toàn góc là lỗi hay được chuyển thành 5] | | | | Ảnh màn hình | Q-007 |

Legend: ○ đạt · × không đạt (ghi mã bug) · △ đạt có ghi chú · − chưa thực hiện (ghi lý do)

Coverage: V-04 chưa có test case. Thiết kế chưa quy định thông báo khi xung đột cập nhật → câu hỏi Q-008.
