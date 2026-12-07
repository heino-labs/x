# Example — Final Report (Vietnamese)

Facts in this example are illustrative.

**Báo cáo sự cố: Sai số tiền đơn hàng ngày cuối tháng — 2026/10/31**

**1. Tóm tắt**

Ngày 2026/10/31, màn hình đặt hàng tính sai phí vận chuyển cho 37 đơn hàng. Đã sửa dữ liệu 37 đơn. Bản sửa lỗi đã phát hành ngày 2026/11/02. Trạng thái: đã giải quyết.

**2. Xin lỗi**

Chúng tôi xin lỗi vì sự cố đã ảnh hưởng đến khách hàng của quý công ty.

**3. Diễn biến**

- 2026/10/31 09:12 — Hệ thống bắt đầu tính sai phí vận chuyển.
- 2026/10/31 14:40 — Bộ phận CS của quý công ty báo lỗi.
- 2026/10/31 15:10 — Chúng tôi gửi báo cáo lần đầu.
- 2026/10/31 18:30 — Chúng tôi sửa dữ liệu 37 đơn hàng.
- 2026/11/02 10:00 — Chúng tôi phát hành bản sửa lỗi.

**4. Phạm vi ảnh hưởng**

- Chức năng: tính phí vận chuyển trên màn hình đặt hàng.
- Thời gian: 2026/10/31 09:12–2026/11/02 10:00.
- Số đơn bị ảnh hưởng: 37 đơn. Tổng chênh lệch: 18.500 yên.

**5. Hiện tượng**

Đơn đặt ngày 31 bị tính phí vận chuyển của tháng tiếp theo.

**6. Nguyên nhân trực tiếp**

Hàm tính phí cộng 1 tháng vào ngày đặt hàng để tìm bảng phí. Với ngày 31, phép cộng chuyển sang ngày 1 của tháng sau nữa.

**7. Phân tích なぜなぜ**

Nguyên nhân phát sinh (発生原因):

1. Tại sao tính sai phí? → Hàm tra bảng phí dùng sai tháng với ngày 31.
2. Tại sao dùng sai tháng? → Hàm cộng tháng bằng cách cộng 30 ngày.
3. Tại sao cộng 30 ngày? → Lập trình viên tự viết hàm thay vì dùng thư viện ngày tháng.
4. Tại sao tự viết hàm? → Quy tắc coding của dự án không quy định cách xử lý ngày tháng.

Nguyên nhân lọt lỗi (流出原因):

1. Tại sao test không phát hiện? → Không có test case cho ngày cuối tháng.
2. Tại sao không có test case? → Danh sách quan điểm test cho trường ngày tháng không có mục "ngày cuối tháng".
3. Tại sao danh sách không có? → Danh sách quan điểm test được lập riêng cho từng màn hình, không có danh sách chung cho trường ngày tháng.

**8. Biện pháp tạm thời**

Chúng tôi đã sửa dữ liệu 37 đơn hàng. Rủi ro còn lại: không có.

**9. Biện pháp triệt để**

Thay hàm tự viết bằng hàm cộng tháng của thư viện. Đã phát hành ngày 2026/11/02.

**10. Biện pháp phòng ngừa tái phát**

- Thêm quy tắc "chỉ dùng thư viện ngày tháng đã chỉ định" vào quy tắc coding. Phụ trách: anh Nam. Hạn: 2026/11/08. (Xử lý nguyên nhân phát sinh 4.)
- Tạo danh sách quan điểm test chung cho trường ngày tháng: cuối tháng, năm nhuận, cuối năm, múi giờ. Phụ trách: chị Lan. Hạn: 2026/11/10. (Xử lý nguyên nhân lọt lỗi 3.)

**11. Kiểm tra lan rộng (横展開)**

Chúng tôi tìm thấy 3 chỗ khác cộng tháng bằng 30 ngày. Cả 3 chỗ sẽ được sửa trong bản phát hành 2026/11/09.

**12. Bước tiếp theo**

Chúng tôi sẽ báo cáo kết quả sửa 3 chỗ trên vào ngày 2026/11/09.

— End —
