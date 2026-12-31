# Tải bản web khi kết nối bị ngắt

Trang đầu từng nhúng khoảng 384 KB phông chữ; mã game, worker và dữ liệu bản đồ được lấy bằng những yêu cầu lớn. Khi đường truyền ngừng giữa chừng, tải lại cả tệp có thể tiếp tục thất bại, rồi màn hình báo không tải được dữ liệu game.

Bản web nay có trang đầu khoảng 44 KB, các phông chữ giữ nguyên được tách thành tệp nhỏ. `boot.js` tải mã game bằng `readAsset()` rồi chạy bằng URL Blob. Worker cũng được tải qua cùng đường này trước khi tạo.

`readAsset()` yêu cầu từng phần 128 KiB, tối đa ba yêu cầu song song cho một tệp. Chỉ phần lỗi cần thử lại. Mã kiểm tra `Content-Range`, kích thước phần nhận được và tổng kích thước để không ghép nhầm dữ liệu. Nếu máy chủ bỏ qua Range và trả toàn bộ tệp, vẫn đọc được như cũ. Bản HTML chơi offline tiếp tục dùng dữ liệu nhúng.

Kiểm tra:

- `node test/assets.mjs`: ghép từng phần, thử lại riêng phần hỏng, giới hạn số yêu cầu, dữ liệu gzip, máy chủ bỏ qua Range và phản hồi sai.
- `node test/web-start.mjs`: trình duyệt PC vào chơi trên máy chủ giả lập cắt mọi lượt tải lớn hơn 192 KiB và làm lỗi một phần bản đồ.
- `node test/web-start.mjs https://tay-do.vercel.app`: kiểm tra vào chơi trên production.

Trường hợp tải dữ liệu thất bại trước menu khác với việc iOS đóng tiến trình sau khi vào chơi. Không dùng thông báo tải dữ liệu để kết luận lỗi giải mã âm thanh.
