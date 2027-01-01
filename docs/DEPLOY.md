# Deploy bản web

## Ghép các nhánh rồi xuất bản

```sh
npm run release
```

Hoặc bấm đúp `4-Merge-build-deploy.bat` trên Windows. Commit và push công việc của bạn trước khi chạy; thư mục có phần sửa chưa commit sẽ được giữ nguyên và quy trình dừng.

Script fetch `origin`, lấy `origin/main` mới nhất và danh sách các nhánh remote. Những nhánh đã nằm trong main được bỏ qua; commit còn thiếu được merge lần lượt trong worktree `build/release-*`. Script không dùng force push, reset hay tự chọn một bên khi conflict.

Sau khi merge, script cài đúng dependency bằng `npm ci`, build và kiểm tra dữ liệu, chạy các bài thử Node, vào game trên trình duyệt, chơi lại các nhiệm vụ và đo hiệu năng. Máy cần Chrome; có thể đặt biến `CHROME` nếu dùng vị trí khác hoặc Edge. Khi đạt, script kiểm tra remote chưa đổi trong lúc thử, push kết quả lên `main`, rồi chạy deploy production. Nhánh đang làm và main local được fast-forward nếu không có thay đổi riêng. Sau đó có thể khởi động lại local để xem bản mới.

Nếu conflict/build/test lỗi, remote main không bị đẩy bản lỗi; đường dẫn worktree được in ra để sửa hoặc xem lại. Nếu push main đã xong mà bước deploy lỗi, main vẫn giữ các commit đã kiểm tra và có thể chạy `npm run deploy` để thử xuất bản lại. Không tự ghi đè những thay đổi xuất hiện khi quy trình đang chạy.

```sh
npm run release:check
```

Lệnh này merge/build/chạy thử trong worktree riêng, giữ bản thử để xem, **không push và không deploy**. Chỉ lấy commit đã có trên remote; thay đổi chưa push không tự được đưa vào bản xuất bản. Đây là thao tác xuất bản theo lệnh, không phải tác vụ tự chạy mỗi khi ai đó push.

## Chỉ deploy mã hiện tại

Chạy ở thư mục mã nguồn sau khi đã cài bằng `npm ci`:

```sh
npm run deploy
```

Trên Windows có thể bấm đúp `3-Deploy-web.bat`. Máy cần Node.js 20 trở lên, npm và kết nối mạng. Vercel CLI 69.12.0 được npm tải vào bộ nhớ đệm, không thêm thư viện vào game.

Script thực hiện tuần tự:

1. Build bằng `tools/prepare-online.mjs` vào `build/vercel-online`.
2. Kiểm tra trang đầu, đủ các nhóm tài nguyên và mã kiểm tra SHA-256 của từng tệp public.
3. Kiểm tra đăng nhập Vercel. Nếu chưa đăng nhập, CLI hiển thị liên kết để chủ tài khoản duyệt.
4. Xác minh dự án `tay-do` trong scope `thien1pro1s-projects` đã tồn tại, rồi liên kết thư mục build với đúng dự án.
5. Deploy production, sau đó kiểm tra HTML ở `https://tay-do.vercel.app` khớp với bản vừa build. Có thử lại trong lúc alias/CDN cập nhật.

Bước nào lỗi thì dừng. Nếu Vercel đã nhận bản deploy nhưng bước xác minh mạng lỗi, script báo rõ; xem trang Deployments của dự án trước khi chạy lại.

Chỉ kiểm tra build, không đăng nhập hoặc xuất bản:

```sh
npm run deploy:check
```

Script build mã **hiện tại**, kể cả thay đổi chưa commit. Khi làm chung, tự pull/merge và thử game trước khi chạy. Script không tự thao tác Git, không tạo dự án thay thế và không sửa biến môi trường Redis. Thông tin đăng nhập do Vercel CLI quản lý; không chép token vào kho Git. Toàn bộ thư mục build đã được bỏ qua bởi `.gitignore`.

Để chơi local:

```sh
npm run dung
npm run choi-local
```

Mở `http://127.0.0.1:4173`. Máy chủ đọc bản build khi khởi động; sau khi build lại, dừng máy chủ cũ rồi khởi động lại để nhận bản mới.
