# Chơi trên iPhone

iPhone/iPad vào game không bật âm thanh. Sau khi chơi ổn, mở **Cài đặt → Âm thanh → Bật âm thanh** nếu muốn. Nếu không khởi động được thiết bị âm thanh, game tiếp tục chạy không tiếng và nút cho phép thử lại.

Mức đồ họa trên iOS giới hạn bóng và phản chiếu 512 px, tắt MSAA, AO và vật liệu nặng. Máy tính giữ các mức đồ họa hiện có.

Game đánh dấu lúc chuyển từ menu vào chơi. Nếu trang bị đóng hoặc tải lại trước khi chạy đủ tám giây, lần mở tiếp tự dùng chế độ nhẹ và tắt âm thanh. Dữ liệu nhiệm vụ không bị xóa. Sau một lần vào chơi thành công, dấu này tự được xóa.

Âm thanh không được giải mã lúc iPhone vào game. Khi bật thủ công, các tệp được nạp lần lượt; tệp Ogg không được trình duyệt hỗ trợ bị bỏ qua. Khởi động thiết bị âm thanh và giải mã đều có thời hạn chờ; tệp lỗi được ghi nhớ để tránh thử lại mỗi khung hình.

## Kiểm tra

- `node test/mobile-session.mjs`: phiên bị gián đoạn, phục hồi, giữ dữ liệu lưu.
- `node test/mobile-start.mjs --iphone`: Chromium với cấu hình iPhone, lỗi giải mã Ogg, bật tiếng thủ công, thử lại tải tài nguyên, phục hồi WebGL.
- `node test/mobile-start.mjs --iphone --stalled-audio`: thiết bị âm thanh không phản hồi vẫn không chặn game.
- `PLAYWRIGHT_MODULE=/path/to/playwright node test/ios-webkit.mjs`: WebKit với cấu hình iPhone 14 Pro Max, xoay màn hình, thiết bị âm thanh không phản hồi, tiếp tục chơi và phục hồi phiên. Playwright chỉ là công cụ thử bên ngoài, không phải thư viện của game.

Các bài thử trên máy tính không mô phỏng chính xác giới hạn bộ nhớ hay việc Safari bị hệ điều hành đóng trên iPhone thật. Chưa có nhật ký lỗi từ thiết bị để kết luận âm thanh là nguyên nhân duy nhất.
