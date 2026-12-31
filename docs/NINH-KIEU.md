# Khu tượng đài Bác Hồ ở bến Ninh Kiều

Mô hình trong `src/ninhkieu.js` dựng bằng hình học, không đưa ảnh tham chiếu vào texture. Gồm tượng đồng giơ tay phải, bệ đá nâu đỏ có dòng chữ, lư hương, trang trí hoa sen bằng khung kim loại, sân nâng và bậc thang rộng có dải đá giữa, đèn năm quả cầu, cờ và chậu cây cắt tròn. Bậc thang đi lên được; bệ tượng, bồn cây và cột đèn có va chạm.

- Tỷ lệ tượng cao khoảng 7,2 m, bệ 3,6 m theo [Du lịch Cần Thơ](https://canthotourism.vn/vi/benninhkieu) và [Cục Du lịch Quốc gia Việt Nam](https://vietnamtourism.vn/index.php/tourism/items/1679/1).
- Bố cục cảnh quan đối chiếu ảnh Street View do người dùng cung cấp (ảnh ghi tháng 5/2026).
- Hướng toàn bộ sân và tượng được xoay 180° theo lần sửa hướng của người dùng, mặt hướng về phía Thủ Khoa Huân. Sân dưới bậc thang kéo tới mép ngoài vỉa hè Thủ Khoa Huân theo đoạn đường trong dữ liệu bản đồ, cắt chéo theo mép đường; chừa nguyên lòng đường. Điểm nhảy nhanh trong menu P tự lấy hướng từ cấu hình mô hình.
- Vị trí tâm trong game, kích thước sân, chi tiết khuôn mặt, cây và hoa trang trí là mô phỏng ước lượng; chưa phải bản khảo sát hoặc quét 3D.
- Mép bên sân được cắt theo mép ngoài vỉa hè Hai Bà Trưng, kể cả mặt sàn, bậc, nền lát và vùng va chạm. Cây/chậu/đèn quá sát mép cũng được bỏ khỏi lòng đường. Đường phố giữ nguyên tuyến trong dữ liệu bản đồ.

Kiểm tra riêng: `node test/play.mjs tuong-dai test/tuong-dai.json`. Bài kiểm tra chụp nắng, mây, mưa, chiều và đêm; kiểm tra xoay đúng 180°, sân chạm mép vỉa hè Thủ Khoa Huân, đường đi lên sân và va chạm bệ tượng.

Khu trang nghiêm: trong sân tượng đài không đánh, đá, quăng đồ được; người khác cũng không đánh lại, và xe không vào được (hàng trụ đá thấp đánh dấu ranh). Ranh lấy từ `memorialQuiet` trong `src/ninhkieu.js`, dùng ở `fight.js`, `drive.js`, `hero.js`, `loose.js`. Kiểm tra: `node test/khu-tuong-dai.mjs`.

Cập nhật căn trục: toàn bộ sân và bậc tượng đài song song đoạn Hai Bà Trưng từ (74.75,-88.1) tới (38.25,-18), khối lùi 6.2 m về phía công viên để giữ đủ bề ngang mà không lấn đường. `test/tuong-dai.json` kiểm tra trục và đường đi bộ lên bậc; `test/noi-that.mjs` kiểm tra toàn bộ đỉnh mesh không vượt mép vỉa hè.
