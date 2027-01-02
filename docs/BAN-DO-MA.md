# Muốn sửa gì thì mở tệp nào

Mọi tệp nằm trong `src`.

## Chia phần cho nhóm

| Phần | Tệp chính |
|---|---|
| Ghép các nhánh remote vào main, kiểm tra rồi xuất bản | `../tools/sync-main.mjs`; hướng dẫn `DEPLOY.md` |
| Build và deploy bản web Vercel | `../tools/deploy.mjs`, `../tools/prepare-online.mjs`; hướng dẫn `DEPLOY.md` |
| Trang web đầu vào và tải dữ liệu từng phần, thử lại khi mạng ngắt | `boot.js`, `assets.js`; tách tệp trong `../build.mjs` |
| Khởi động và phục hồi phiên iPhone bị gián đoạn | `mobile-session.js`, `main.js`; hướng dẫn: `../docs/IPHONE.md` |
| Cảm giác lái: ga, thắng, độ bám, drift, sang số | `tire.js` |
| Danh sách loại xe, tốc độ, va chạm, đèn xe | `drive.js` |
| Khoang lái nhìn từ trong xe (phím V) | `cabin.js` (táp lô, vô lăng, kim, cần gạt mưa), `hero.js` đoạn `camera` |
| Hình dáng xe hơi, siêu xe, xe mui trần | `autodata.js` (số đo), `auto.js` (dựng), `fleet.js` (đời xe, màu, đèn, biển số), `rides.js` (mâm, cánh gió, khoang mui trần) |
| Hình dáng xe máy | `motodata.js` (số đo), `moto.js` (dựng) |
| Ghế phi công online, đồng bộ vị trí đỗ | `airframes.mjs`, `../api/online.mjs` |
| Máy bay hai động cơ, cánh quạt, điều khiển bay | `airplane.js` |
| Doanh trại Võ Văn Kiệt hư cấu, kho súng, báo động và xe tăng lấy lái được | `camp.js`, `campbuild.js`, `camplive.js`, `tank.js`; mô tả: `DOANH-TRAI.md` |
| Sân bay Cần Thơ, đường băng 06/24, sân đỗ và nhà ga | `airfield.js`, `airfielddata.js`, `airport.js`, `airportterminal.js` |
| Sân bay hoạt động: vé, an ninh, cửa lên máy bay, lịch bay, khách và xe đưa đón | `airportgate.js`, `airportservice.js`, `airporttraffic.js`; khoang hành khách trong `aircraftmodel.js` |
| Nhân vật Học và camera | `hero.js` |
| Ăn uống, thay đồ, đồ trong nhà, mua hàng rong | `hands.js` (động tác ở `anim.js`, đoạn `acts`), hình đồ vật cầm tay ở `gear.js` |
| Mặt, tóc, dáng, quần áo của Học | `tools/blender-hoc/` (đọc `DOC.md` trong đó). Đừng chạy `node tools/people.mjs hoc` rồi đóng gói: nó ra lại bản Học cũ |
| Dáng đi, chạy, đánh | `anim.js`, `fight.js` |
| Nhiệm vụ và lời thoại | `story.js` (nội dung), `quest.js` (cách chạy) |
| Câu nói của người đi đường | `say.js` |
| Tiệm, nhà, đồ mua được | `rooms.js`, `shops.js` |
| Bên trong Vincom Xuân Khánh: dựng tầng, tiệm, đi lại | `mall.js` |
| GO! Cần Thơ: dựng hai tầng, tiệm và giá, đồ đạc, hình in, thang cuốn và mua hàng | `gobuild.js`, `godata.js`, `gokit.js`, `gotex.js`, `golive.js`; mặt ngoài: `go()` trong `big.js` |
| Bên trong GO! và tòa Nam Á Bank: vào/ra, thang máy, tầng, quầy kệ và tương tác | `visits.js`, `visitbuild.js`, `visitdata.js`; nguồn: `../docs/NOI-THAT.md` |
| Góc Xuân Thủy – Đường số 3: dãy nhà theo ảnh, ban công cong, cổng và sân cây | `xuanthuy.js`; đặt nền/cây trong `sites.js`, mô hình trong `landmarks.js` |
| Tên tiệm từng tầng Vincom | `malldata.js` |
| Đồ đạc trong Vincom | `mallkit.js` |
| Thang máy Vincom | `lift.js` |
| Rạp phim tầng 5, vé, màn hình | `cinema.js`, phim ở `data/phim.mp4` |
| Điện thoại, trộm xe, công an | `phone.js`, `heist.js`, `cops.js` |
| Từng con đường nhìn ra sao | `streets.js`, `kerbside.js`, `ground.js` |
| Nhà phố, tòa nhà lớn (hàm `dress`, `rooftop`), bảng hiệu | `house.js`, `textures.js` |
| Lồng đèn | `lantern.js` |
| Dãy tiệm trệt + hai tầng căn hộ vào được, cầu thang chữ U Phan Đình Phùng giữa Hải Thượng Lãn Ông và Ngô Đức Kế | `phandinhphung.js`; mặt sàn/va chạm lối đi ở `world.js`; mô tả: `../docs/NHA-PHO.md` |
| Đồ đạc bên trong tiệm (kệ, tủ mát, sào áo, quầy, bàn ghế) | `shopkit.js` |
| Chùa Ông, chợ cổ, nhà thờ Chánh tòa, chùa Munir Ansay, chùa Phật Học, nhà cổ Bình Thủy (dựng theo hình thật; `PLOTS` là khoảnh đất không mọc cây, `floor()` là nền bước lên được) | `famous.js` |
| Địa điểm lớn: bến, chợ, cầu, Vincom, trường, công viên | `places.js`, `landmarks.js`, `big.js`, `sites.js`, `compounds.js` |
| Tượng đài Bác Hồ, bệ đá, sân bậc thang và cảnh quan ở bến Ninh Kiều | `ninhkieu.js`; tích hợp mặt sàn ở `world.js` |
| Điểm nhảy nhanh trên bản đồ | `spots.js` |
| Cái Răng, Hưng Phú, tòa Royal / Nam Á Bank, ghe hàng chợ nổi | `cairang.js`, `data/hung-phu-reference.json`; dữ liệu và cách dựng: [CAI-RANG.md](CAI-RANG.md) |
| Người đi bộ và xe cộ trong phố | `town.js`, `traffic.js`, `signals.js` |
| Chó, mèo, bồ câu, ghe | `critters.js`, `life.js` |
| Lá rơi, bướm, đàn cò, chim én, đom đóm, cá quẫy, khói bếp | `ambient.js` |
| Mưa, giờ trong ngày | `weather.js`, `env.js` |
| Đồ vật ngoài đường: bưng, quăng, đá, tông văng, ngồi ghế | `loose.js` (luật chơi), `models.js` (hình), `tilegen.js` (đặt ở đâu) |
| Chất liệu: gạch, tôn, vải, gỗ, kim loại, sần và bóng | `matter.js` |
| Nhạc, tiếng động | `sound.js` |
| Màn hình, bản đồ nhỏ, cài đặt | `ui.js`, `mapview.js`, `../index.html` |
| Dựng hình, bóng đổ, nước | `render.js`, `shaders.js`, `world.js`, `tilegen.js` |

## Vài điều cần biết

- Đơn vị là mét. `x` là hướng đông, `z` là hướng nam, `y` là lên cao.
- Xe: đầu xe là `+z`, bên trái xe là `+x`.
- `main.js` là nơi bắt đầu, có vòng lặp chính và phần nhận phím, chuột, tay cầm.
- `worker.js` và `core.js` dựng phố ở luồng riêng cho khỏi giật, nên không đụng được vào trang.
- Mở console của trình duyệt, gõ `GAME` để xem mọi thứ đang chạy. Ví dụ `GAME.goTo(-100, -140)` để nhảy tới đường Phan Đình Phùng.

## Việc nên làm trước

- Bẻ khóa và đánh nhau: chỉnh cho đã tay hơn.
- Cái Răng đã có dữ liệu địa lý mở rộng và mô hình Hưng Phú / Nam Á Bank; cần đối chiếu thêm từng mặt tiền. Bình Thủy và sân bay còn sơ sài.
- Nhà và tiệm nhỏ ở các đường phụ mới gần đúng, cần người rành từng khu.
- Nhiệm vụ mới, thêm chỗ bí ẩn.

- `src/hangdua.js`: đảo dừa và các quầy thức ăn Hàng Dừa.
- `src/roadfit.js`: sửa mặt bằng nhà mô phỏng xâm phạm đường, đồng bộ hình và va chạm.
- `src/hotelbuild.js`: sảnh Mường Thanh, nhà hàng, hội nghị và phòng nghỉ có phòng tắm riêng; dùng hệ thang máy `Visits`.
- `src/nguyenkim.js`: siêu thị điện máy hai tầng gần công viên Lưu Hữu Phước, thay cụm nhà giả người dùng đánh dấu.

## Địa điểm bổ sung

- `src/sports.js`, `data/sports-places.json`: ghim, số sân mini, mặt bằng và địa điểm dịch chuyển.
- `src/sportsbuild.js`: cụm sân 5 người, lưới, đèn, cầu môn và khu nghỉ.
- `src/localvenues.js`, `data/local-venues.json`: Hoàng Tử 1, Điện Máy Xanh và bốn cây xăng.
- `src/localvenuebuild.js`: mô hình quán bida đi vào được, mặt tiền điện máy và trạm xăng.
- `docs/SAN-MINI-VA-DIA-DIEM.md`: nguồn tham khảo và mức độ chắc chắn của bố trí.
- `src/cornerdata.js`: bốn góc Nguyễn Văn Linh – 3/2, hệ tọa độ hai trục đường và danh mục hàng.
- `src/cornerbuild.js`: mô hình cửa hàng hai mặt tiền, hai cửa vào, trần cao và nội thất sáng.
- `src/localcommerce.js`: giao dịch lưu theo nhân vật, nhân viên cửa hàng và nhân viên xếp bi Hoàng Tử 1.
- `docs/NGA-TU-NVL-32.md`: tham khảo, cách tương tác và giới hạn mô phỏng bốn cửa hàng.
