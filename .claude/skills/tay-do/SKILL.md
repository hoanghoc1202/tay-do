---
name: tay-do
description: Hướng chung khi làm game Tây Đô (game 3D thế giới mở Cần Thơ trong kho này). Đọc trước khi sửa bất cứ thứ gì trong src, thêm nhiệm vụ, xe, nhà, nhân vật, chỉnh đồ họa, màu sắc, trời, hoặc khi chạy thử, kéo bản mới và đẩy mã lên GitHub.
---

# Làm game Tây Đô theo cùng một hướng

Trả lời bằng tiếng Việt, câu ngắn, dễ hiểu với người không rành kỹ thuật.

## Luôn làm trước tiên: kéo bản mới

Trước khi chạy game hoặc bắt đầu sửa, lấy bản mới nhất rồi mới làm:

1. `git status`. Có phần sửa dở thì commit vào nhánh riêng trước, đừng xóa của ai.
2. `git fetch origin`, coi có gì mới: `git log --oneline HEAD..origin/main` và `git branch -r` để thấy nhánh của bạn khác.
3. `git pull --ff-only` trên `main`, hoặc ghép `origin/main` vào nhánh đang làm.
4. `node build.mjs` rồi mới mở `build/game.html`.
5. Nói cho người dùng biết có gì mới từ bạn khác.

## Game này là gì

- Thế giới mở ở Cần Thơ, tự do như GTA nhưng là đồ của mình: không lấy tên, hình, nhạc, xe hay chữ của game khác.
- Nhân vật chính tên mặc định là Học: đẹp trai, hơi đô con, áo thun, quần jean, mang giày.
- Đường phố theo bản đồ thật. Các địa điểm lớn (bến Ninh Kiều, Vincom, ĐH Cần Thơ, công viên Lưu Hữu Phước...) làm giống thật và chi tiết. Muốn sửa thì tra bản đồ, hình thật rồi mới làm.
- Xe đúng dáng xe hay gặp ở Việt Nam. Không gắn logo hãng.
- Nhiệm vụ, lên cấp, tiền, đồ để mua, chỗ bí ẩn để khám phá. Lời thoại giọng miền Tây.
- Lái xe phải mượt như game đua. Máy nhắm tới: Windows, card RTX 3050, chơi không cần mạng.

## Hình phải ra sao

Câu nhớ: **tươi tắn, nắng đẹp, chi tiết thật**. Đừng làm xám, đừng làm nhạt.

- **Trời** xanh đậm, đặc sắc khi nắng; có mây trắng có khối. Trời phải đổi theo thời tiết và giờ: trong, vài cụm mây, nhiều mây, mưa, sương, hoàng hôn cam tím, đêm có đèn. Trời mưa thì dịu xuống nhưng vẫn hơi xanh, không xám chết.
- **Nắng** gắt và sạch, bóng đổ sẫm mà còn thấy chi tiết. Vào hẻm tối thì mắt tự thích nghi.
- **Màu** xe, áo, bảng hiệu, hoa lên rõ. Cây xanh tươi, không xanh huỳnh quang.
- **Mặt đường và vỉa hè** có tuổi: từng viên gạch một sắc khác nhau, ron tối, rêu nhẹ, nhựa đường bạc nắng, có vết vá và vết nứt nhỏ.
- **Cây cỏ** dày, có khối, nắng xuyên qua lá, cỏ có hoa dại, lá rung theo gió.
- **Vật liệu** nhìn ra được là gì: xi măng nhám, gỗ có thớ, tôn, vải, kính soi phố. Tránh cảm giác nhựa.
- **Xe** sơn bóng soi trời đất, mâm xe rõ, đuôi xe chi tiết, chạy nhanh thì cảnh nhòe mà xe vẫn nét.
- **Người** nam nữ đều đẹp, da tự nhiên, dáng đi thật, ăn mặc kín đáo.

Hình tham khảo người dùng đưa: GTA V (nắng, mặt đường, bóng), Forza Horizon 4 (xe, cảm giác tốc độ), Uncharted 4 và Nhất Mộng Giang Hồ (cây cỏ, chiều sâu). Chỉ học cái chất. Không chép hình, không đưa hình đó vào kho.

Các núm chỉnh chính:

| Muốn chỉnh | Ở đâu |
|---|---|
| Màu trời, nắng theo giờ | bảng `K` trong `src/env.js` |
| Độ tươi, sương xa, mây | `sat`, `fog`, `cloud` trong `src/env.js` |
| Thời tiết đổi ra sao | `src/weather.js` |
| Màu cuối cùng, nhòe, lấy nét | `FS_POST` trong `src/shaders.js` |
| Mắt tự thích nghi | `FS_EYE` trong `src/shaders.js` |
| Gạch, nhựa đường, tường cũ | `FS_WORLD` trong `src/shaders.js`, `src/matter.js`, `src/textures.js` |

Tệp nào làm việc gì: coi `docs/BAN-DO-MA.md`. Thêm tệp mới thì thêm một dòng vào đó.

## Cách sửa

- Làm từng phần nhỏ, xong phần nào thử phần đó. Đừng gom nhiều việc vào một lần.
- Viết theo lối mã đang có: không thêm thư viện, không dàn lại cả tệp.
- Phần nặng chỉ bật ở mức `ultra` (`#ifdef HQ`). Mức `high`, `med`, `low` vẫn phải chạy.
- Có gì mới trong lời thoại thì giọng đọc cũ không khớp nữa; nhắc người dùng.

## Thử trước khi đẩy lên

```
node build.mjs
node test/chup-canh.mjs truoc     # chụp trước khi sửa
node test/chup-canh.mjs sau       # chụp sau khi sửa, mở từng hình ra soi
node test/nhiem-vu.mjs            # chơi lại nhiệm vụ, phải ổn hết
node test/do-muot.mjs ultra 20    # đo độ mượt, đặt RTX=1 để dùng card rời
```

- Phải mở hình ra coi thật, soi lỗi: vật lơ lửng, chồng nhau, cháy sáng, răng cưa, chữ sai dấu.
- Sửa hình thì soi đủ nắng, mây, mưa, chiều, đêm, không chỉ một cảnh.
- Mốc mượt trên RTX 3050 mức `ultra`: giữa khoảng 14 ms, 99% dưới 30 ms. Đang mở game khác thì số đo và bài thử nhiệm vụ sẽ sai.
- Thử không được phần nào thì nói thẳng là chưa thử.

## Đẩy lên

- Bạn bè làm chung: mở nhánh riêng, đẩy nhánh, tạo Pull Request như `docs/LAM-CHUNG.md`. Chủ kho mới đẩy thẳng `main`.
- Mỗi phần xong và thử ổn thì đẩy liền phần đó, ghi một câu tiếng Việt nói đã làm gì.
- `git fetch` ngay trước khi đẩy. Không bao giờ dùng force push.
- Bị conflict mà không rõ giữ bên nào thì hỏi, đừng tự bỏ phần của bạn khác.

**Kho này công khai.** Không đưa lên: hình chụp người thật, tên và email riêng, mật khẩu, khóa, đường dẫn trong máy, nhạc hay hình có bản quyền, logo hãng, đồ lấy từ game khác, tệp trong `build`.
