# GO! Cần Thơ và Nam A Bank

Đi bộ tới cửa chính để vào. Đi lại qua cầu thang giữa hai tầng đầu, hoặc tới bảng thang máy và bấm **E** để chọn tầng (chuột, phím lên/xuống và Enter). Tới cửa tầng trệt để ra ngoài. Khi lưu trong nhà, điểm tiếp tục vẫn nằm ngoài cửa để tránh kẹt bản lưu.

GO! có hai tầng. Tầng trệt là cửa vào, góc Tết, khu ẩm thực, các tiệm và tiNiWorld; tầng trên là đại siêu thị, rạp phim, khu trò chơi và vài tiệm lớn. Hai thang cuốn chạy thật và tự chở người đứng yên. **E** tại chỗ để xe lấy xe đẩy, tại quầy hàng mở bảng chọn món, tại quầy tính tiền mở hoá đơn rồi bấm từng tờ tiền để đưa (hoặc Enter để đưa cho gọn), có thối lại; máy gắp thú 10.000 đ một lần. Mọi giá trong GO! lấy từ một bảng ở `src/godata.js`, nên giá treo, giá trên kệ và giá ở quầy luôn khớp nhau.

Nam A Bank có tám quầy, ghế chờ, máy lấy số, khu giao dịch số và tầng tư vấn. Các tầng trên bố trí văn phòng và phòng họp, đi bằng thang máy.

## Đối chiếu ảnh công khai

- [Báo Cần Thơ: Chủ động ổn định thị trường hàng hóa cuối năm](https://baocantho.com.vn/chu-dong-on-dinh-thi-truong-hang-hoa-cuoi-nam-a193750.html): ảnh GO! Cần Thơ cho thấy trần sáng, dầm nổi, đèn dài, cột trắng có đai đỏ, bảng treo đỏ/vàng và quầy rau quả. Đây là cơ sở cho màu sắc, ánh sáng và hàng hóa.
- Báo Cần Thơ, các bài có hình GO! Cần Thơ mới hơn: [24/12/2026](https://baocantho.com.vn/sieu-thi-tang-toc-phuc-vu-tet-a225206.html), [24/2/2026](https://baocantho.com.vn/hang-viet-phu-song-mua-kinh-doanh-tet-a198959.html), [31/1/2026](https://baocantho.com.vn/go-ban-thit-heo-tuoi-khong-loi-nhuan-phuc-vu-tet-nguyen-dan-2026-a197919.html): cơ sở cho màu bảng, hàng Tết, quầy thịt, rau quả.
- Tên tiệm lấy từ [Viet Foundation](https://vietfoundation.com.vn/vi/gomall-can-tho), [Mytour](https://mytour.vn/vi/blog/bai-viet/top-5-trung-tam-thuong-mai-pho-bien-nhat-tai-can-tho.html), [MoMo](https://www.momo.vn/cinema/rap/lotte-cinema/lotte-cai-rang-179), [LUG.vn](https://lug.com.vn/lug-vn-khai-truong-cua-hang-tai-go-can-tho). Các nguồn này cũ hơn, nên có tiệm nay có thể đã dời hoặc đóng. Chưa tìm được danh sách tiệm năm 2026.
- [Giới thiệu trung tâm thương mại Cần Thơ](https://toplist.vn/top-list/trung-tam-thuong-mai-noi-tieng-nhat-can-tho-37019.htm): tham khảo hai tầng thương mại và các nhóm gian hàng.
- [Nam A Bank: thông tin chi nhánh](https://www.namabank.com.vn/chi-nhanh-1): chi nhánh sử dụng một phần tầng trệt và tầng 2 tòa Royal trên đường Lý Thái Tổ.
- [Nam A Bank: khai trương tòa nhà Cần Thơ](https://www.namabank.com.vn/khai-truong-toa-nha-nam-a-bank-can-tho-diem-nhan-moi-cho-kinh-te-dong-bang-song-cuu-long) và [Thanh Niên: khai trương trụ sở mới](https://thanhnien.vn/nam-a-bank-can-tho-khai-truong-tru-so-moi-diem-nhan-cho-khu-vuc-mien-tay-1851498100.htm): ảnh sảnh giao dịch có ốp gỗ sáng, quầy vàng/trắng, biển số xanh và trần có đèn hắt vàng.

Không tìm được sơ đồ mặt bằng công khai đủ để xác nhận vị trí từng phòng. Kích thước phòng, số quầy, vị trí cầu thang/thang máy, gian hàng và đồ nội thất là bố trí mô phỏng phục vụ đi lại. Các tầng văn phòng trên tầng 2 của Royal là không gian giả định, không khẳng định là khu làm việc thực tế của ngân hàng. Không tải ảnh, logo hay mô hình từ các nguồn này vào game.

## Mã và kiểm tra

`src/visitdata.js` giữ cửa và tầng; `src/visitbuild.js` dựng nội thất ngân hàng và khách sạn; GO! nằm riêng ở `src/gobuild.js` (dựng hai tầng), `src/godata.js` (tiệm, bảng, giá), `src/gokit.js` (đồ đạc siêu thị), `src/gotex.js` (hình in), `src/golive.js` (thang cuốn, khách, xe đẩy, giỏ hàng); mặt ngoài ở `go()` trong `src/big.js`; `src/visits.js` giữ lối vào/ra, va chạm, chuyển tầng và tương tác. Chỉ dựng và giữ trên màn hình tầng đang ở; các tầng khác được tạo khi cần. Dùng cơ chế trong nhà sẵn có của Vincom.

Chạy `node test/noi-that.mjs` sau `node build.mjs` để kiểm tra cửa thật, hai chiều cầu thang, các tầng thang máy, tương tác, điểm lưu và khôi phục cảnh ngoài trời/Vincom. Ảnh kiểm tra nằm trong `build/shots` và không đưa vào Git.
