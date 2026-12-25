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

Cấp, nhiệm vụ và kỷ lục cá nhân lưu trên máy. Chọn **Xếp hạng** để xem hoặc tham gia bảng điểm trực tuyến.

## Bảng xếp hạng

- Ván thường tính cho Hôm nay và Mọi thời đại. Ván Thử thách ngày chỉ tính cho bảng riêng. Ngày mới bắt đầu lúc 00:00 giờ Việt Nam (UTC+7).
- Nhập biệt danh rồi bấm Tham gia hoặc Gửi điểm ở màn hình kết quả. Chỉ những ván có điểm từ đợt 1 trở đi mới được gửi. Bảng hiển thị Top 50 và hạng cá nhân. Cùng điểm thì người đạt trước đứng trên.
- Mỗi trình duyệt có một mã ngẫu nhiên. Không dùng tài khoản Supabase Auth. Xóa dữ liệu trang hoặc đổi trình duyệt sẽ mất liên kết với hạng cũ. Tên có thể trùng nhau.
- Khi tham gia, game gửi mã, tên, điểm, đợt, số drone hạ được, số phát bắn, ngày và chế độ tới Supabase. Chỉ tên, điểm và thứ hạng được công khai. Dừng gửi điểm sẽ bỏ hàng chờ, giữ các thành tích đã gửi.
- Nếu mất mạng, game giữ điểm tốt nhất đang chờ của từng chế độ và thử gửi lại khi có mạng hoặc mở lại game trong ngày. Kết quả chưa đồng bộ hết hạn lúc 00:00. Game không tự tải lên các kỷ lục cũ từ máy.
- Máy chủ kiểm tra giới hạn và tính hợp lệ cơ bản. Game tính điểm trên trình duyệt nên không thể đảm bảo chống gian lận.

### Triển khai riêng

Chạy toàn bộ `leaderboards.sql` trong SQL Editor của dự án Supabase. Đặt Project URL và publishable key của dự án vào `leaderboards.js`. Không đưa khóa bí mật vào game. Bảng `dtp_private.scores` chỉ truy cập qua hai hàm `public.dtp_board` và `public.dtp_submit` đối với người chơi. Không cần bật đăng nhập ẩn danh.

Hình camera chỉ hiển thị trên máy người chơi, không được ghi hay gửi đi.

Chạy tại máy: `python3 -m http.server 8765` rồi mở http://localhost:8765

## Đồ họa

Súng, quái, phòng và hiệu ứng là 3D (WebGL, thư viện [three.js](https://threejs.org), giấy phép MIT), dựng hoàn toàn bằng code trong `src/gfx.js`. Máy không có WebGL sẽ tự dùng bản vẽ 2D.

Sau khi sửa `src/gfx.js`, đóng gói lại thành `gfx.js` (cần Node):

```
npm install --no-save three@0.188.0 esbuild
npx esbuild src/gfx.js --bundle --minify --format=esm --target=es2021 --outfile=gfx.js
```

## Âm thanh

Trong Cài đặt, chỉnh âm lượng hoặc bấm Nghe thử súng để nghe vũ khí đang dùng. Trình duyệt lưu mức âm lượng trên máy.

Tệp `sfx.wav` chứa 10 đoạn hiệu ứng tạo bằng Sound, đã cắt, cân mức và ghép thành một tệp mono 24 kHz. Các mốc thời gian nằm trong `clips` ở `index.html`. Khi thay tệp, cập nhật mốc tương ứng và tăng phiên bản URL để tránh bộ nhớ đệm cũ. Nếu trình duyệt chưa tải hoặc giải mã được tệp, game dùng hiệu ứng Web Audio có sẵn.
