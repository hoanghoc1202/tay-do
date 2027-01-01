# Học dựng bằng Blender

Cần Blender 5.3 và phần thêm MPFB (đặt biến `MPFB` trỏ tới thư mục của nó). Chạy trong thư mục này, theo thứ tự:

1. `blender -b -P nan.py`: nặn mặt và dáng theo `mat.json`, ra `hoc-nan.blend`.
2. `blender -b hoc-nan.blend -P dung7.py`: thân, áo polo, quần tây.
3. `blender -b -P dung8.py -- 2048`: phụ kiện, màu da và vải, tóc.
4. `blender -b -P sangame.py`: đổi sang định dạng của game, ra `build/people/hoc.*` (ba mức chi tiết, giày mới dựng ở đây).
5. Về gốc kho: `node tools/pack-people.mjs --only hoc`, rồi `node build.mjs`.

Nón bảo hiểm và cân nặng xương bàn chân lấy từ bản Học trước, để ở `build/people-cu/`. Muốn có lại thì chạy `node tools/people.mjs hoc` rồi đổi tên `build/people` thành `build/people-cu`.

Tóc trên đỉnh là bộ phận số 5: tự giấu khi đội nón (xem `pal` trong `src/anim.js`).
