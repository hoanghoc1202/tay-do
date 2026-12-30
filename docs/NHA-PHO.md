# Hai dãy nhà theo ảnh người chơi

## Phan Đình Phùng

Giữ tám gian mặt tiền theo thứ tự đã xác nhận: Cháo gà Tuyết Vân, nhà không biển, Trường An, Bích Hằng, Mạnh Phát, nhà không biển, Quốc Trung, nhà không biển.

Lối chung ở mé trái Bích Hằng có cầu thang chữ U. Mỗi chặng lên tầng gồm hai vế rộng 1,2 m chạy ngược chiều, nối bằng chiếu nghỉ sâu 1,3 m ở nửa cao độ. Đi hết vế đầu, băng qua chiếu nghỉ rồi quay 180° để lên vế thứ hai. Khoảng cách đứng giữa hai chặng xếp tầng là 3,6 m. Sàn khoét lỗ thật cho thang, có tay vịn giữa hai vế và chắn miệng thang ở tầng trên cùng.

Cửa hàng giữ ở tầng trệt. Theo yêu cầu bổ sung, phía trên có hai tầng căn hộ, cao độ 3,75 m và 7,35 m. Mỗi tầng có tám cửa căn hộ mở, hành lang phía trước và phía sau; bên trong có giường, tủ bếp, ghế và đồ dùng. Nội thất và tầng thêm phía trên là mô phỏng theo yêu cầu, không phải mặt bằng thực tế được khảo sát.

Hình học, cửa, đồ nội thất và mặt đi cùng dùng các thông số trong `src/phandinhphung.js`. Kiểm tra `node test/play.mjs phan-dinh-phung test/phan-dinh-phung.json` gồm cả nhân vật thực sự đi lên/xuống hai tầng qua hai vế và kiểm tra cửa của 16 căn hộ.

## Xuân Thủy – Đường số 3

Hai ảnh Street View do người chơi cung cấp (ảnh ghi tháng 8/2020), cùng xác nhận giao với Đường số 3, là cơ sở dựng mặt tiền. Vị trí và hướng giao lộ lấy từ hai đường Xuân Thuỷ / Đường Số 3 trong dữ liệu bản đồ hiện có, không thay tuyến đường.

Dãy nhà có căn góc trắng với ba ban công cong, cột nhỏ, hàng rào sắt, sân cây; cạnh đó là nhà trắng cửa cổng chéo và ô thoáng, nhà xám có ban công, mái cổng ngói, cây bóng mát và ghế đá. Không chép ảnh vào texture hoặc tái hiện bảng tên cá nhân. Kích thước, màu vật liệu và bố trí cây là ước lượng từ ảnh.

Mô hình ở `src/xuanthuy.js`, thay các nhà sinh tự động nằm trong đúng phạm vi dựng lại; kiểm tra riêng `node test/play.mjs xuan-thuy test/xuan-thuy.json`. Trong menu **P**, tìm **Xuân Thủy** để đến góc phố.
