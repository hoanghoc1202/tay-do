# Cái Răng và khu Hưng Phú

Bản đồ mở rộng bao phủ địa giới hai phường Cái Răng và Hưng Phú hiện nay, tức phạm vi quận Cái Răng trước sắp xếp năm 2025. Có thêm vùng hai bờ quanh chợ nổi để người chơi tiếp cận bằng đường bộ và đường sông. Dữ liệu OpenStreetMap được lấy ngày 30/12/2026.

## Phần dựa trên bản đồ thực

- Địa giới: OSM relations `10136998` (Cái Răng), `10136993` (Hưng Phú).
- Bổ sung 554 đoạn đường, 107 nhóm mặt nước và 85 đoạn sông rạch chưa có trong bản đồ nền.
- Bổ sung/cập nhật 5.539 mặt bằng công trình OSM. Nhà mô phỏng cũ bị chồng lên công trình mới được bỏ khỏi phần dựng hình và va chạm.
- Khu Hưng Phú 1 dùng đường bao OSM way `1457819783`; mạng đường Quang Trung, Lý Thái Tổ, Trần Văn Trà, Nguyễn Ngọc Bích, Hoàng Thế Thiện giữ tọa độ bản đồ.
- Có 219 địa điểm được ghi nhận từ OSM và 20 điểm đến nhanh trong menu **P → Địa điểm**. Có Chợ Cái Răng, Ba Láng, Thường Thạnh, bến xe trung tâm, Cảng Cái Cui và Nam A Bank Cần Thơ.
- Giữ nguyên mã và tọa độ các công trình nền ở Ninh Kiều, tránh thay đổi vị trí nhà, tiệm, các địa điểm dùng bởi nhiệm vụ và bản lưu.

Nguồn tọa độ là dữ liệu cộng đồng OSM, không phải hồ sơ đo đạc địa chính. Độ chi tiết phụ thuộc phạm vi đã được người đóng góp lập bản đồ. Độ lượng tử hóa 5 cm khi đóng gói không có nghĩa dữ liệu đầu vào chính xác tới 5 cm.

## Nam Á Bank và mức độ mô phỏng

Nam A Bank Cần Thơ được dựng riêng tại tòa Royal, lô 3A đường Lý Thái Tổ, KDC Hưng Phú 1. Điểm tham chiếu được đối chiếu ở `10.0183453, 105.7822219`. Tòa nhà có 12 tầng nổi theo thông tin công bố; mô hình có khối đế hai tầng, tháp kính ánh vàng, nẹp ngang sáng, biển chữ, mái vào và cây cảnh phía trước.

OSM way `542576784` ở khu đất này vẫn ghi một quán cũ. Bản dựng bỏ khối nhà cũ tại khu đất, thay bằng mô hình riêng có va chạm. Tọa độ `10.024723, 105.77443` trong dịch vụ định vị công khai của ngân hàng trỏ về khu địa chỉ cũ ở Ninh Kiều nên không được dùng.

Kích thước tháp/khối đế, khoảng cách nẹp kính, màu kính, vỉa hè và cây cảnh là ước lượng từ ảnh ngoại thất, không phải bản vẽ thi công. Nhà ở quanh KDC thiếu dữ liệu tầng được mô phỏng; không khẳng định từng mặt tiền, tầng cao hay bảng hiệu giống hoàn toàn ngoài đời. Không đưa ảnh chụp, ảnh vệ tinh hoặc logo tải từ nguồn khác vào texture của game.

Ghe hàng, vị trí neo, trái cây và cây bẹo ở chợ nổi là cảnh sinh hoạt mô phỏng trong phạm vi mặt nước thật, không phải vị trí cố định của từng ghe ngoài đời. Tâm chợ `10.0050, 105.7460` là điểm đại diện, không phải một bến tàu cụ thể.

## Nguồn tham chiếu

- [Dữ liệu OpenStreetMap và ODbL](https://www.openstreetmap.org/copyright).
- [Thông tin sắp xếp đơn vị hành chính Cần Thơ](https://xaydungchinhsach.chinhphu.vn/sap-xep-dvhc-danh-sach-103-xa-phuong-cua-thanh-pho-can-tho-moi-119250622174653206.htm).
- [Nam A Bank thông báo chuyển đến tòa Royal](https://www.namabank.com.vn/bo-cao-thay-doi-dia-diem-chi-nhanh-can-tho).
- [Báo Cần Thơ: khai trương tòa nhà, quy mô 12 tầng nổi](https://baocantho.com.vn/khai-truong-tru-so-moi-nam-a-bank-can-tho-a150928.html).
- [Vị trí tòa nhà đang hoạt động](https://www.google.com/maps/search/?api=1&query=10.0183453,105.7822219&query_place_id=ChIJxzKnVrRjoDERW_fEWgdxr_4).
- [Điểm đại diện chợ nổi](https://xtour.travel/places/cai-rang-floating-market).

Chi tiết nguồn, ngày dữ liệu, OSM IDs và những thuộc tính suy đoán nằm trong `data/cai-rang-sources.json`; tham chiếu mô hình ngân hàng nằm trong `data/hung-phu-reference.json`. Ghi nguồn OSM trong giao diện và giấy phép ODbL của dữ liệu bản đồ được giữ nguyên.

## Dựng lại dữ liệu

```sh
node tools/fetch-cai-rang.mjs
node tools/build-cai-rang.mjs
npm run dung
```

Dữ liệu thô được lưu ở `osm-raw/cai-rang/` (không đưa vào Git). Trình biên dịch lấy bản đồ nền từ commit `0aea5289042b4ad6286ada4a7c6de02728f3d2a2` trong lịch sử Git, rồi bổ sung khu vực mới một lần để giữ ổn định các ID cũ. Có thể truyền tệp nền gốc khi không có lịch sử Git:

```sh
node tools/build-cai-rang.mjs osm-raw/cai-rang data /path/to/original-city.bin
```

Game đã build vẫn chạy offline, không gọi dịch vụ bản đồ khi chơi. Khi thay đổi kích thước bản đồ, bộ đệm che nền xa và texture che nền tự lấy kích thước theo `City.NX/NZ`.

## Kiểm tra

```sh
node test/cai-rang.mjs
node test/cai-rang-ui.mjs
node test/ten-nguoi-choi.mjs
```

Kiểm tra địa giới không bị cắt, nén/giải nén dữ liệu khớp, ID nền không đổi, kết nối đường từ Ninh Kiều, điểm đến không nằm trong nhà/nước, tuyến ghe không đi lên bờ, va chạm tòa ngân hàng và kích thước bộ đệm dựng địa hình. Kiểm tra trình duyệt chụp các khu vực ở `build/shots/`, kiểm tra lỗi JavaScript/WebGL và mô hình ngân hàng ban ngày/ban đêm.
