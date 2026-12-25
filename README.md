# Drone Trong Phòng

Game bắn drone chạy trên trình duyệt: điện thoại là súng laser, căn phòng là đấu trường.

**Chơi ngay:** https://truongvukt2000.github.io/bansungonline/

- Mở bằng Safari (iPhone) hoặc Chrome (Android), cho phép camera và cảm biến chuyển động.
- Đứng yên một chỗ, chỉ xoay người. Chơi trong phòng riêng, đủ sáng.
- Trên máy tính: rê chuột để xoay, chuột trái hoặc Space để bắn, giữ chuột phải hoặc Shift để ngắm. R nạp đạn, Q bật khiên, E dùng EMP, T bỏ qua hướng dẫn. Esc hoặc P để tạm dừng và trả con trỏ. Nếu trình duyệt chưa khóa chuột, bấm một lần vào khung chơi để thử lại.

## Có gì trong game

- 4 loại súng và 6 màu, mở dần theo cấp. Không bán gì, không cần tài khoản.
- Bắn gãy cánh quạt để quái chao đảo; drone đỏ lao thẳng vào người chơi.
- Thử thách mỗi ngày: cùng loại súng, luật chơi và đội hình quái cho mọi người, kèm chuỗi ngày.
- 3 nhiệm vụ mỗi ngày, ảnh điểm và link thách bạn bè.
- Tiếng Việt và tiếng Anh. Mở một lần rồi thì mất mạng vẫn chơi được.

Cấp, nhiệm vụ và kỷ lục chỉ lưu trên máy người chơi.

Hình camera chỉ hiển thị trên máy người chơi, không được ghi hay gửi đi.

Chạy tại máy: `python3 -m http.server 8765` rồi mở http://localhost:8765

## Đồ họa

Súng, quái, phòng và hiệu ứng là 3D (WebGL, thư viện [three.js](https://threejs.org), giấy phép MIT), dựng hoàn toàn bằng code trong `src/gfx.js`. Máy không có WebGL sẽ tự dùng bản vẽ 2D.

Sau khi sửa `src/gfx.js`, đóng gói lại thành `gfx.js` (cần Node):

```
npm install --no-save three@0.188.0 esbuild
npx esbuild src/gfx.js --bundle --minify --format=esm --target=es2021 --outfile=gfx.js
```
