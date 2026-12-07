# Example — Integration Test Quality Report (Vietnamese)

All numbers and targets in this example are illustrative, not benchmarks.

**Báo cáo chất lượng: Kiểm thử tích hợp – Phân hệ Đặt hàng v1.2**

**1. Kết luận**

Đạt có điều kiện. Mật độ test và mật độ bug nằm trong chỉ tiêu, và số bug mới đã hội tụ. Điều kiện: sửa 1 bug mức Major còn mở (BUG-118) trước ngày 2026/11/20.

**2. Phạm vi**

- Mức test: kiểm thử tích hợp.
- Chức năng: đăng ký, sửa, huỷ, tìm kiếm đơn hàng (4 màn hình).
- Thời gian: 2026/10/20–2026/11/10.
- Phiên bản: build 1.2.0-rc3. Môi trường: STG.

**3. Kết quả thực hiện**

| Kế hoạch | Đã thực hiện | ○ | × | △ | − | Tỷ lệ thực hiện | Tỷ lệ đạt |
|---|---|---|---|---|---|---|---|
| 420 | 418 | 409 | 1 | 8 | 2 | 99,5% | 97,8% |

1 case × do BUG-118 (còn mở). 2 case chưa thực hiện: chờ môi trường kết nối hệ thống thanh toán (Q-021).

**4. Chỉ số**

Quy mô: 6,0 KLOC (dòng mới + sửa, không tính comment).

| Chỉ số | Tính toán | Giá trị | Chỉ tiêu (nguồn: tiêu chuẩn chất lượng của công ty) | Đánh giá |
|---|---|---|---|---|
| Mật độ test | 418 ÷ 6,0 | 69,7 case/KLOC | 50–100 | Trong chỉ tiêu |
| Mật độ bug | 27 ÷ 6,0 | 4,5 bug/KLOC | 2–6 | Trong chỉ tiêu |

**5. Hội tụ bug**

Số bug mới mỗi tuần: tuần 1: 14, tuần 2: 9, tuần 3: 4. Trong 5 ngày test cuối không phát sinh bug mới, trong khi vẫn thực hiện 96 case. Đánh giá: đã hội tụ.

**6. Phân tích bug**

- Theo nguyên nhân: lỗi lập trình 15, lỗi thiết kế 7, thiếu spec 3, môi trường test 2.
- Theo công đoạn phát sinh: thiết kế cơ bản 3, thiết kế chi tiết 7, lập trình 15, khác 2.
- Theo chức năng: huỷ đơn hàng 13 (48%), các chức năng còn lại 4–6 mỗi chức năng.

**7. Đánh giá**

- Chức năng huỷ đơn hàng tập trung 48% số bug. 9/13 bug liên quan đến hoàn tiền một phần. Chúng tôi đã thêm 24 case cho hoàn tiền một phần. Kết quả: phát hiện thêm 1 bug, đã sửa. Sau đó không phát sinh bug mới.
- 7 bug phát sinh ở công đoạn thiết kế chi tiết nhưng phát hiện ở kiểm thử tích hợp. Review thiết kế chi tiết chưa có quan điểm "trạng thái đơn hàng". Đã thêm quan điểm này vào checklist review.

**8. Vấn đề tồn đọng**

- BUG-118 (Major): hiển thị sai tổng tiền khi huỷ 2 lần liên tiếp. Phụ trách: anh Nam. Hạn: 2026/11/20.
- 2 case chưa thực hiện: chờ môi trường thanh toán. Phụ trách: chị Lan. Hạn: [cần xác nhận: ngày có môi trường].

— End —
