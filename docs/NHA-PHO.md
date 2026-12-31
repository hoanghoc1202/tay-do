# Hai dãy nhà theo ảnh người chơi

## Phan Đình Phùng

Giữ tám gian mặt tiền theo thứ tự đã xác nhận: Cháo gà Tuyết Vân, nhà không biển, Trường An, Bích Hằng, Mạnh Phát, nhà không biển, Quốc Trung, nhà không biển.

Lối chung ở mé trái Bích Hằng có cầu thang chữ U từ trệt lên lầu 1. Thang từ lầu 1 lên lầu 2 nằm sau nhà, phía ngoài hành lang sau. Mỗi chặng gồm hai vế rộng 1,2 m ngược chiều, nối bằng chiếu nghỉ sâu 1,3 m. Có hành lang bên hông nối hành lang trước với phía sau để không phải đi xuyên căn hộ khác. Sàn lầu 2 ở đầu nhà đã lấp kín vị trí thang cũ; mỗi miệng thang đều có tay vịn và chắn an toàn.

Cửa hàng giữ ở tầng trệt. Phía trên có hai tầng căn hộ, cao độ 3,75 m và 7,35 m. Mỗi tầng có tám căn với gian sinh hoạt/bếp phía trước và thêm một phòng ngủ phía sau; cửa thông phòng, cửa trước và cửa sau đều đi qua được. Sửa theo hướng hiện đại: tường sáng, sàn đá khổ lớn, lan can kính khung kim loại, TV, sofa, tủ bếp và đèn trần. Mặt bằng mở rộng và nội thất là mô phỏng theo yêu cầu, không phải mặt bằng thực tế được khảo sát.

Hình học, cửa, đồ nội thất và mặt đi cùng dùng các thông số trong `src/phandinhphung.js`. Kiểm tra `node test/play.mjs phan-dinh-phung test/phan-dinh-phung.json` gồm cả nhân vật thực sự đi lên/xuống hai tầng qua hai vế và kiểm tra cửa của 16 căn hộ.

## Xuân Thủy – Đường số 3

Hai ảnh Street View do người chơi cung cấp (ảnh ghi tháng 8/2020), cùng xác nhận giao với Đường số 3, là cơ sở dựng mặt tiền. Vị trí và hướng giao lộ lấy từ hai đường Xuân Thuỷ / Đường Số 3 trong dữ liệu bản đồ hiện có, không thay tuyến đường.

Dãy nhà có căn góc trắng với ba ban công cong, cột nhỏ, hàng rào sắt, sân cây; cạnh đó là nhà trắng cửa cổng chéo và ô thoáng, nhà xám có ban công, mái cổng ngói, cây bóng mát và ghế đá. Theo lần xác nhận vị trí sau cùng, toàn bộ dãy nhà được xoay 180° quanh giao lộ để chuyển sang góc chéo đối diện, bao gồm cả cổng, cây, nền lát và điểm tới nhanh. Không chép ảnh vào texture hoặc tái hiện bảng tên cá nhân. Kích thước, màu vật liệu và bố trí cây là ước lượng từ ảnh.

Mô hình ở `src/xuanthuy.js`, thay các nhà sinh tự động nằm trong đúng phạm vi dựng lại. Kiểm tra bằng `node test/play.mjs xuan-thuy test/xuan-thuy.json`. Điểm đến nhanh **Xuân Thủy** trong menu **P** chỉ hiện khi chơi cùng người khác.

## Tiện nghi căn hộ
Mỗi căn hộ hai tầng có PC RGB với nhãn RTX 3060, bàn phím LED, màn hình, tủ lạnh hai ngăn, máy lạnh và nhà vệ sinh riêng gồm bồn cầu, lavabo, gương kính phản chiếu môi trường và vòi sen. Căn hẹp phía Bích Hằng được mở rộng phòng sau vào phần phía trên lối thang tầng dưới để giữ đủ chỗ cho phòng vệ sinh và lối đi. Gương dùng phản xạ môi trường của engine, chưa phản chiếu nhân vật thời gian thực.
