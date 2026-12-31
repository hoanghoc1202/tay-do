# Tòa án cũ và căn chỉnh nhà sát đường

Người dùng xác định khu đất đầu phía tây Hàng Dừa, giữa Phan Bội Châu và Phan Chu Trinh, cần có tòa án. Tòa nhà kính ở góc bên kia đường được giữ, chỉnh riêng.

Nguồn xác minh địa chỉ cũ 61 Phan Đình Phùng:
- https://tuoitre.vn/nld/di-xem-duong-hoa-nghe-thuat-can-tho-gui-xe-o-dau-196260214081840997.htm
- https://www.foody.vn/can-tho/rex-coffee-phan-dinh-phung (mô tả vị trí đầu Phan Bội Châu, trong sân tòa án cũ).

Chưa có ảnh mặt tiền rõ, được xác minh đúng công trình tại số 61. Mô hình hai tầng màu vàng nhạt, mái ngói, cửa chớp và sảnh cột là bản dựng ước lượng, cần đối chiếu thêm; không dùng ảnh trụ sở mới Nguyễn Văn Cừ để nhận là ảnh tòa án cũ. Không đưa ảnh tham khảo vào game.

`blockdata.js`: hai khối `goc`, `goc2` được căn song song Phan Đình Phùng và thu vào sau mép vỉa hè. Các cánh nhà khác được rà bằng toàn bộ hình chữ nhật, lùi các mép chạm đường.

`roadfit.js`: kiểm tra nhà chữ nhật mô phỏng còn lại trên toàn bản đồ, đối với đường có tên, rộng từ 5 m và cấp đường ≤ 6, không tính cầu. Chỉ chỉnh nhà xâm phạm mặt đường trên 0,5 m. Góc gần pháp tuyến đường được căn lại; mặt bằng sửa nằm trong mặt bằng cũ, không lấn nhà bên cạnh. Nhà giả không đủ diện tích an toàn được bỏ. Hình vẽ, dữ liệu va chạm và worker dùng cùng dữ liệu đã chỉnh. Không ép nhà theo một lưới phương hướng chung.
