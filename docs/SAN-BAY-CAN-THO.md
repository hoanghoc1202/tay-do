# Cảng hàng không quốc tế Cần Thơ

Mở **P → Bình Thủy → Nhà ga sân bay Cần Thơ** để đến trước cửa sảnh đến. Đi qua cửa kính đang mở, theo biển **Lên tầng 2** và đi lên thang cuốn. Sảnh đi có 24 quầy, khu chờ và lối ra đường đón trả khách tầng trên. Chọn **Sân bay Cần Thơ** để tới sân đỗ và lên máy bay bằng **F**. Từ sân đỗ, lăn bánh theo vạch vàng đường lăn S4 ra đường băng 06/24.

Ở tầng 2, nhân viên bán vé trực tại quầy 15 và hai quầy có biển **Vé máy bay** cạnh thang cuốn. Bấm **E** để mua vé tham quan khứ hồi giá 350.000 đồng. Qua lối mở bên phải sảnh đi, đến máy soi giữa dưới biển **An ninh**, bấm **E** và chờ kiểm tra vé. Vào khu chờ, đợi cửa 4 hoặc 5 mở rồi bấm **E** cạnh cửa. Trên điện thoại, dùng nút tương tác tương ứng. Máy bay sẽ lăn bánh, cất cánh, bay một vòng qua Cần Thơ, hạ cánh và trả bạn về sảnh đến. Khi ngồi ghế cửa sổ, có thể bấm **F** hoặc chạm **Nhận quyền lái** để tự lái chiếc máy bay đó.

Hai chuyến bay tự động chạy lệch nửa vòng để tách nhau trên đường băng và đường lăn. Máy bay tự động đợi khi có máy bay khác chắn đường. Lịch và vé trong phòng chung được mô phỏng riêng trên từng máy. Vé chơi đơn dùng tiền trong bàn chơi, còn phòng chung dùng số dư của phiên.

Nhà ga, nội thất, sân trước, đài kiểm soát và cầu ống lồng dùng mẫu `Can Tho International Airport - 2026.blend`. Mô hình được căn theo đường lăn, sân đỗ và đường băng 06/24 của bản đồ game. Hai đầu đường băng dùng tọa độ AIP Việt Nam với kích thước 3.000 × 45 m. Bản offline và online đều dùng `data/airport.gz`, tạo từ Blender bằng lệnh sau.

```sh
blender -b 'Can Tho International Airport - 2026.blend' -P tools/export-airport.py
blender -b 'Vietjet Air A321neo.blend' -P tools/export-vietjet.py
node build.mjs
```

Mẫu Vietjet trong `Vietjet Air A321neo.blend` có ba mức chi tiết và được đóng gói vào `data/vietjet.gz`. Thân dài 44,51 m, sải cánh 35,80 m, sơn đỏ-vàng với mũi trắng và sao vàng trên động cơ. [Bản vẽ kích thước A321neo của Airbus](https://www.aircraft.airbus.com/sites/g/files/jlcbta126/files/2025-07/AC_A321_20250715.pdf#page=69) · [Ảnh A321neo Vietjet VN-A537 tại Hamburg](https://tapchihangkhong.vn/a321neo-thu-3-trong-nam-cua-vietjet-ve-den-tan-son-nhat-2855.html)

- [Sơ đồ và thông số sân bay VVCT trong AIP Việt Nam](https://aim.vatm.vn/images/stories/vnaic.vn/SanPhamDichVu/AIPVietNam/AIP/2026-03-19-AIRAC/html/eAIP/VV-AD-2.VVCT-en-GB.html)
- [Ảnh vệ tinh Google Maps](https://www.google.com/maps/@10.0800,105.7169,3585m/data=!3m1!1e3)
- [Dữ liệu đường lăn, sân đỗ và nhà ga © OpenStreetMap contributors (ODbL)](https://www.openstreetmap.org/way/169186384) · [Giấy phép dữ liệu](https://www.openstreetmap.org/copyright)
- [Thông tin nhà ga từ ACV](https://acv.vn/vi/vca/gioi-thieu-vca/thong-tin-san-bay-vca1?id=113905) · [Mặt tiền từ Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Can_Tho_Airport1.JPG) · [Mặt sân đỗ và cầu ống lồng](https://nqs.1cdn.vn/2026/05/15/24C9_san-bay-can-tho-1778815385012476939604.jpg) · [Ảnh sảnh đi](https://baodautu.vn/de-xuat-som-dau-tu-nang-cap-cac-hang-muc-cang-hang-khong-quoc-te-can-tho-d409256.html)
- [Thông số A321 từ Vietnam Airlines](https://www.vietnamairlines.com/be/en/vietnam-airlines/our-fleets/airbus-a321) · [Màu sơn Vietnam Airlines](https://spirit.vietnamairlines.com/wp-content/uploads/2024/07/863-huy-02153515-e1722226043854.jpg) · [Màu sơn VietJet Air](https://vj-prod-website-cms.s3.ap-southeast-1.amazonaws.com/files/vanchuyenthvj-1598345059779.jpg)
