# Doanh trại Võ Văn Kiệt trong game

Tham khảo vị trí tổng quát từ ảnh bản đồ người dùng cung cấp: khu Phi trường 31 cũ, phía trong đường Võ Văn Kiệt, gần Đồng Văn Cống và Nguyễn Đệ. Không sao chép bản đồ nội bộ, vị trí kho thật, lực lượng hay hệ thống bảo vệ. Tên doanh trại, cổng, kho, nhà xe, lính và toàn bộ nhiệm vụ đột nhập là hư cấu.

Nguồn công khai về tuyến đường: [Báo Cần Thơ – Khánh thành đường Võ Văn Kiệt](https://baocantho.com.vn/khanh-thanh-duong-vo-van-kiet-a55198.html). Đối chiếu ảnh người dùng và trục đường có sẵn trong dữ liệu bản đồ của game; chưa xác minh cổng thực địa. Công trình trong game là một khu chơi nhỏ, không đại diện toàn bộ khu đất khoanh đỏ.

Vào **Địa điểm → Bình Thủy → Doanh trại Võ Văn Kiệt**. Đi qua cổng rộng 14 m. Hai xe tăng ở nhà xe phía trái; bấm F mở trò bẻ khóa, bấm F khi vạch đi vào vùng sáng. Không đập kính để mở xe tăng. Mở được thì lái bằng W/S, A/D; F xuống xe. Xe tăng có mô hình riêng với xích, bánh chịu tải, giáp, tháp pháo và nòng; hiện chức năng là lái, chưa có bắn pháo.

Kho vũ khí nằm phía phải, có cửa và sàn đi vào được. Đến bàn súng, bấm E để lấy súng cùng 60 viên đạn. Giới hạn 180 viên, mỗi lần lấy cách nhau 90 giây trong phiên. J hoặc nút Đánh/Bắn để bắn, U để cầm/cất; điện thoại có nút Cầm/cất súng. Súng raycast dừng ở tường, địa hình; đạn và quyền sở hữu lưu cùng tiến trình chơi đơn. Báo động và lính canh áp dụng chơi đơn; online chưa có sát thương súng giữa người chơi, dùng cơ chế đồng bộ phương tiện sẵn có. Kho và xe không cần nhiệm vụ mở khóa.

Lấy xe hoặc đồ trong kho gây báo động và truy đuổi trong chơi đơn. Lính canh có giới hạn khu đuổi và thời gian báo động. Xe tăng được giữ khi rời vùng để không bị hệ thống xe phố tự dọn trong phiên; không tự sinh lại xe đã lấy. Bản đồ trong game vẫn dùng trục đường thật, tường và tất cả đồ mới nằm phía trong ranh đất.

Kiểm tra: `node --test test/doanh-trai.mjs`; `node test/doanh-trai-play.mjs` (cần Chrome). Thêm `--touch` để thử giao diện cảm ứng với cấu hình trình duyệt iPhone; đây không phải kiểm tra trên máy iPhone thật. Ảnh các thời tiết trong `build/shots/doanh-trai-*.jpg`.
