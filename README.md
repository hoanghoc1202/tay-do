# Tây Đô

Game 3D thế giới mở ở Ninh Kiều, Cần Thơ. Nhân vật chính là Học: đi bộ, chạy xe, lái ghe, làm nhiệm vụ, mua đồ, đi khám phá phố.

Game chạy trên trình duyệt (Chrome hoặc Edge) và chơi được khi không có mạng. Phần dựng hình 3D tự viết bằng WebGL2, không dùng Unity hay Unreal.

## Chạy thử trên máy bạn

1. Cài [Node.js](https://nodejs.org) bản LTS.
2. Tải mã nguồn về. Muốn cùng sửa thì làm theo [docs/LAM-CHUNG.md](docs/LAM-CHUNG.md).
3. Bấm đúp `1-Cai-dat.bat`. Chỉ cần làm một lần.
4. Bấm đúp `2-Dung-va-choi.bat`. Mỗi lần sửa xong thì bấm lại tệp này để coi kết quả.

Máy Mac hoặc Linux: chạy `npm install`, rồi `npm run dung`, rồi mở `build/game.html`.

Lần đầu vào game, nhập tên nhân vật (tối đa 24 ký tự). Tên được lưu cùng tiến trình và dùng trong hội thoại, điện thoại. Bàn chơi cũ chưa có tên sẽ hỏi một lần khi chơi tiếp, giữ nguyên tiến trình.

Khu Cái Răng đã được mở rộng theo OpenStreetMap, có chợ nổi, Ba Láng, Thường Thạnh, Cảng Cái Cui và phần chi tiết KDC Hưng Phú 1 / Nam A Bank tại tòa Royal. Bấm **P → Địa điểm** để tới. Xem [phạm vi, nguồn và mức độ chính xác](docs/CAI-RANG.md).

## Máu, đánh trả và lái máy bay

Nhân vật bắt đầu với 100 máu. Đòn đánh và tốc độ xe tông quyết định lượng máu mất. Hết máu, bạn hồi đầy máu tại nhà trong chế độ chơi đơn hoặc tại điểm vào phòng ở bến Ninh Kiều khi chơi online.

- **J** đấm, **K** đá, **L** đỡ, **Q** né. Trên điện thoại, chạm **Đấm**. Người đi đường trưởng thành có thể đánh trả khi bị đánh. Trong phòng chung, đánh người đang bình thường sẽ khiến bạn bị đánh dấu 20 giây. Bất kỳ ai đánh trả người đang có dấu đều được tính là tự vệ.
- Mở **P → Bình Thủy → Nhà ga sân bay Cần Thơ**. Lên tầng 2, bấm **E** ở quầy 15 để mua vé, rồi qua an ninh và đợi cửa 4 hoặc 5 mở. Trên máy bay, ngồi đến khi về sảnh đến hoặc bấm **F** để nhận quyền lái. Xem [bố cục và nguồn tham khảo](docs/SAN-BAY-CAN-THO.md).
- Mở **P → Bình Thủy → Sân bay Cần Thơ**. Đi đến cạnh một máy bay đang đậu và nhấn **F**. **W/S** tăng hoặc giảm tốc, **A/D** bẻ lái. Từ khoảng 87 km/h, giữ **Space** để cất cánh. Thả phím để giữ độ cao khi đủ tốc độ.
- Giữ **C** để hạ độ cao. Giảm tốc và giữ cánh ngang, nhả **C** ngay trước khi chạm đường băng để tiếp đất nhẹ. Dùng **S** đến khi dừng rồi nhấn **F** để xuống. Trên điện thoại, dùng cần trái để rẽ và các nút **Ga**, **Phanh**, **Lên**, **Xuống**.

## Các lệnh hay dùng

Muốn ghép **tất cả nhánh remote còn thay đổi** vào `main`, build, chạy thử rồi deploy: chạy **`npm run release`** hoặc bấm **`4-Merge-build-deploy.bat`**. Phải commit và push phần đang làm trước. Script ghép trong worktree riêng; conflict hoặc bài thử lỗi sẽ dừng trước khi push `main`. Dùng `npm run release:check` để thử quy trình mà chưa push/deploy. [Chi tiết và cách xử lý conflict](docs/DEPLOY.md).

Để cập nhật bản web, chạy **`npm run deploy`** hoặc bấm đúp **`3-Deploy-web.bat`** trên Windows. Script tự build, kiểm tra dữ liệu, đăng nhập Vercel nếu cần, deploy vào dự án `tay-do` của `thien1pro1s-projects`, rồi kiểm tra trang [tay-do.vercel.app](https://tay-do.vercel.app) trả đúng bản mới. Lần đầu cần mở liên kết đăng nhập mà CLI hiển thị và duyệt bằng tài khoản có quyền vào dự án.

Dùng **`npm run deploy:check`** để chỉ build và kiểm tra, chưa xuất bản. Script lấy mã đang có trong thư mục làm việc; không tự pull, merge, commit hay push. Nó không ghi token vào mã nguồn hoặc đổi các biến môi trường của dự án. Chi tiết: [docs/DEPLOY.md](docs/DEPLOY.md).

| Lệnh | Để làm gì |
|---|---|
| `npm run dung` | Dựng bản thử vào `build/game.html` |
| `npm run canh` | Canh mã, lưu tệp nào là dựng lại liền |
| `npm run nen` | Dựng bản nén để gửi cho người chơi |
| `npm run choi-local` | Chạy bản đã build tại `http://127.0.0.1:4173` |
| `npm run deploy` | Build và deploy bản web lên Vercel |
| `npm run deploy:check` | Chỉ build và kiểm tra dữ liệu web |
| `npm run release` | Merge các nhánh remote vào main, build, chạy thử, push main và deploy |
| `npm run release:check` | Merge/build/chạy thử trong bản riêng, chưa push hoặc deploy |
| `npm run thu-lai` | Đo tăng tốc, thắng, ôm cua, drift của từng loại xe |
| `npm run thu-nhiem-vu` | Tự chơi lại các nhiệm vụ để tìm lỗi, cần có Chrome |

## Thư mục

- `src`: mã của game. Muốn sửa phần nào thì coi [docs/BAN-DO-MA.md](docs/BAN-DO-MA.md).
- `data`: bản đồ, người, âm thanh, phông chữ đã đóng sẵn.
- `tools`: công cụ tạo ra những thứ trong `data`. Chỉ cần đến khi muốn làm lại bản đồ, người hoặc âm thanh.
- `test`: các bài chạy thử.
- `build`: kết quả dựng ra, không đưa lên GitHub.

## Nguồn và bản quyền

- Bản đồ: © những người đóng góp [OpenStreetMap](https://www.openstreetmap.org/copyright), giấy phép ODbL. Phải giữ dòng ghi nguồn trong game. Dữ liệu bản đồ trong `data/city.gz` và `data/city.bin` cũng theo giấy phép này.
- Nhạc và tiếng động do máy tự tạo bằng mã trong `tools/nhac.py` và `tools/tieng.py`. Giọng nói tạo bằng mô hình đọc tiếng Việt VieNeu.
- Phông chữ: Be Vietnam Pro, Lobster, Baloo, Big Shoulders Text, Grandstander, Phudu.
- Kiểu xe dựng theo dáng xe ngoài đời, không dùng logo của hãng. Tên xe thuộc về các hãng.
- Không đưa vào kho: nhạc có bản quyền, hình chép trên mạng, logo thật, đồ lấy từ game khác.
ok