# Ngã tư Nguyễn Văn Linh – 3 Tháng 2

Bốn góc theo hình người dùng đánh số: 1 Thế Giới Di Động, 2 Điện Máy Xanh, 3 Nha khoa Tuệ Minh, 4 FPT Shop. Công trình theo hai trục đường hiện có, không ép ngã tư thành hình vuông. Mỗi nơi có hai mặt tiền và hai cửa đi bộ rộng 4,4 m. Sàn, đồ đạc và va chạm dùng cùng hệ tọa độ.

Tầng trệt trần 6,2 m, tường sạch, sàn gạch sáng, đèn LED âm trần, bàn trưng bày và quầy thanh toán. Điện Máy Xanh bảng xanh viền vàng; FPT bảng tối, chữ trắng, khung đỏ theo ảnh người dùng. Đây là mô hình tự dựng, không phải bản đo nội thất thật; không đưa ảnh, logo hoặc quảng cáo có sẵn vào game.

Mỗi cửa hàng điện tử có 14 bàn trưng bày. Điện Máy Xanh có 28 TV, 5 tủ lạnh, 5 máy giặt cửa tròn và 3 máy lạnh treo cao. Hai tiệm điện thoại/laptop có 42 thiết bị trên bàn cùng ba tủ phụ kiện nhiều tầng. Mỗi tiệm điện tử có sáu khách xem hàng, hai nhân viên tư vấn và một thu ngân; chỉ tạo người khi ở gần, xóa khi đi xa. Các lối giữa và đường tới quầy được chừa thông.

Đi bộ tới quầy phía sau, nhấn E hoặc chạm Tương tác để xem hàng. Mua hàng trừ tiền và lưu số lượng trong `quest.s.localPurchases`, còn sau khi tải lại. Điện tử giới hạn một món mỗi loại, đồ chăm sóc răng giới hạn 20. Giá là giá trong game. Chưa có giao hàng về nhà hay cơ chế dùng các thiết bị đã mua. Giao dịch chỉ dành cho chơi một người; không cho mua từ xa hoặc khi thiếu tiền.

Hoàng Tử 1 có ba nhân viên nữ trưởng thành, hai người đi quanh hai dãy bàn và xếp bi theo lượt. Trong phòng bida, nhấn E/chạm Tương tác để nhờ xếp bàn gần nhất. Bi đổi từ vị trí rời sang tam giác trong động tác xếp. Chưa thêm luật chơi bida. Nhân vật là mô hình chung, không tái tạo người trong ảnh.

Mỗi sân mini có cửa trước, sau và cửa bên với khung vàng, bảng LỐI VÀO SÂN và vạch sàn. Lưới chỉ phủ phía trên cửa; khoảng trống và va chạm cho đi bộ qua. Cột đèn giữa sân được dời khỏi cửa bên.

## Tham khảo

- [Thế Giới Di Động 217 đường 3/2](https://www.thegioididong.com/sieu-thi-217-duong-3-2-ngay-nga-tu-3-2-va-nguyen-van-linh-phuong-tan-an-thanh-pho-can-tho-viet-nam-id-675).
- [Điện Máy Xanh 209 đường 3/2](https://www.dienmayxanh.com/dien-may-209-duong-3-va-2-phuong-tan-an-thanh-pho-can-tho-viet-nam-id-15168).
- [Hệ thống Nha khoa Tuệ Minh](https://nhakhoaquoctetueminh.vn/he-thong-chi-nhanh/).
- Ảnh ngã tư, mặt tiền FPT, Điện Máy Xanh và nội thất do người dùng cung cấp. Vị trí góc FPT ưu tiên ảnh đánh số của người dùng; không khẳng định sơ đồ hay địa chỉ cửa hàng hiện hành ngoài đời.

## Kiểm tra

`node --test test/nga-tu.mjs test/san-mini.mjs`: vị trí, đường vào hai cửa, đường tới quầy, đồ đạc không lấn đường, thanh toán, số lượng sở hữu, từ chối mua sai điều kiện và cửa từng sân con.

`node test/nga-tu-play.mjs` và thêm `--touch`: đi qua cửa bằng điều khiển thật, mua ở cả bốn quầy, tải lại kiểm tra đồ sở hữu, nhân viên xếp bi; bản PC còn đi qua các cửa sân và chụp năm thời tiết. Ảnh chỉ lưu trong thư mục build, không đưa lên Git. Chế độ cảm ứng là giả lập trình duyệt, không thay cho thử trên iPhone thật.

Đã chạy 11 bài kiểm tra ngã tư/sân mini, 11 bài doanh trại/deploy, sáu bộ nhiệm vụ h1/q1/q2/q3/q4/rm và lượt mua hàng PC/cảm ứng. Sau khi tăng hàng và khách, lượt PC được chạy lại, xác nhận đủ khách mỗi tiệm và lưu giao dịch. Tuyến lái chuẩn Ultra 20 giây trên máy thử: 1.200 khung, trung vị 16,7 ms, 99% 16,8 ms, không có khung quá 33 ms. Tuyến đo chuẩn nằm trong phố, không phải phép đo riêng bên trong tiệm hay cam kết cho mọi thiết bị.
