# Cùng sửa rồi đồng bộ với nhau

Cả nhóm dùng chung một kho trên GitHub. Ai sửa xong thì đẩy lên, người khác kéo về là có. Không cần biết gõ lệnh, dùng GitHub Desktop là đủ.

## Chủ kho đưa mã lên, chỉ làm một lần

1. Tạo tài khoản ở [github.com](https://github.com). Vào **Settings → Emails**, bật **Keep my email addresses private** để email không hiện trong lịch sử sửa.
2. Cài [GitHub Desktop](https://desktop.github.com) và đăng nhập.
3. Chọn **File → Add local repository**, chọn thư mục `tay-do`. Nó báo chưa có kho thì bấm **create a repository**, rồi **Create repository**.
4. Bấm **Publish repository**, để nguyên dấu chọn **Keep this code private** nếu chỉ muốn người được mời mới thấy.
5. Mời bạn bè theo bước 2 của phần dưới.

## Lần đầu của mỗi người

1. Tạo tài khoản ở [github.com](https://github.com) và đưa tên tài khoản cho chủ kho.
2. Chủ kho vào trang của kho, chọn **Settings → Collaborators → Add people** để mời bạn. Bạn bấm nhận lời mời trong email.
3. Cài [GitHub Desktop](https://desktop.github.com) và đăng nhập.
4. Chọn **File → Clone repository**, chọn kho `tay-do`, rồi bấm **Clone**.
5. Mở thư mục vừa tải về, bấm đúp `1-Cai-dat.bat`.

## Mỗi lần ngồi vào làm

1. **Lấy bản mới**: bấm **Fetch origin**, rồi **Pull origin** nếu có.
2. **Mở nhánh riêng**: chọn **Current branch → New branch**, đặt tên theo việc, ví dụ `them-cho-noi-cai-rang`.
3. **Sửa**, rồi bấm đúp `2-Dung-va-choi.bat` để coi. Vào game không bị lỗi mới làm bước kế.
4. **Lưu lại**: ghi một câu ngắn nói đã làm gì, rồi bấm **Commit**.
5. **Đẩy lên**: bấm **Publish branch**. Những lần sau là **Push origin**.
6. **Xin ghép**: bấm **Create Pull Request**. Một người khác mở ra coi, chạy thử, ổn thì bấm **Merge**.

Ghép xong, mọi người bấm **Pull origin** là máy ai cũng có phần mới.

## Để khỏi đụng nhau

- Mỗi người nhận một phần. Trước khi làm, vào mục **Issues** trên trang của kho ghi việc mình đang làm.
- Mỗi nhánh làm một việc nhỏ, xong là ghép liền, đừng để cả tuần.
- Không tự dàn lại cả tệp bằng công cụ định dạng, vì sẽ đụng vào dòng của người khác.
- Tệp trong thư mục `data` không ghép được. Ai cần làm lại bản đồ, người hoặc âm thanh thì báo nhóm trước.

## Khi GitHub báo "conflict"

Hai người đã sửa cùng một chỗ. Mở tệp bị báo, tìm đoạn nằm giữa `<<<<<<<` và `>>>>>>>`, giữ lại phần đúng, xóa ba dòng dấu đó, dựng thử rồi Commit. Không chắc thì hỏi người viết đoạn kia.

## Lỡ làm hư

Trong GitHub Desktop, mở thẻ **History**, bấm chuột phải vào lần lưu bị hư và chọn **Revert changes in commit**. Bản cũ luôn còn đó.

## Nhờ Claude Code viết giúp

Mở Claude Code ngay trong thư mục của kho rồi nói việc muốn làm. Trong kho có sẵn skill `tay-do`: nó ghi hướng chung của game, hình phải ra sao, cách thử và cách đẩy lên. Claude tự đọc khi làm, hoặc bạn gõ `/tay-do` để nhắc.

Trước khi chạy thử, nhớ kéo bản mới về đã.
