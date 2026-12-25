# Drone Trong Phòng

Game bắn drone chạy trên trình duyệt: điện thoại là súng laser, căn phòng là đấu trường.

**Chơi ngay:** https://truongvukt2000.github.io/bansungonline/

- Mở bằng Safari (iPhone) hoặc Chrome (Android), cho phép camera và cảm biến chuyển động.
- Đứng yên một chỗ, chỉ xoay người. Chơi trong phòng riêng, đủ sáng.
- Trên máy tính: rê chuột để xoay, chuột trái hoặc Space để bắn, giữ chuột phải hoặc Shift để ngắm. R nạp đạn, Q bật khiên, E dùng EMP, T bỏ qua hướng dẫn. Esc hoặc P để tạm dừng và trả con trỏ. Nếu trình duyệt chưa khóa chuột, bấm một lần vào khung chơi để thử lại.

## Có gì trong game

- 4 loại súng và 6 màu. Tiểu liên mở ở cấp 2 (300 XP), súng săn cấp 4 (1.350 XP), súng ray cấp 6 (3.000 XP). Không bán gì, không cần tài khoản.
- Bắn gãy cánh quạt để quái chao đảo; drone đỏ lao thẳng vào người chơi.
- Thử thách mỗi ngày: cùng loại súng, luật chơi và đội hình quái cho mọi người, kèm chuỗi ngày.
- 3 nhiệm vụ mỗi ngày, ảnh điểm và link thách bạn bè.
- Tiếng Việt và tiếng Anh. Mở một lần rồi thì mất mạng vẫn chơi được.

Cấp, nhiệm vụ và kỷ lục cá nhân lưu trên máy. Chọn **Xếp hạng** để xem hoặc tham gia bảng điểm trực tuyến.

## Chơi cùng bạn

1. Với Thi điểm, PvP Online và Co-op, mỗi người chọn phòng ảo hoặc camera độc lập và chỉ ngắm drone ảo. PvP AR 1vs1 và 2vs2 cần camera sau trên tất cả các máy.
2. Vào **Chơi cùng bạn**. Nếu bỏ trống biệt danh, game đặt tên khách cho phiên này. Chọn chế độ và bấm **Tạo phòng**. Mặc định, mọi người đều thấy tên chủ phòng, mã, chế độ và số người. Bỏ chọn **Hiện phòng công khai** trước khi tạo nếu chỉ muốn chia sẻ mã với bạn bè.
3. Máy khác bấm **Vào** ở danh sách **Phòng đang chờ** hoặc nhập mã 10 chữ số và bấm **Vào phòng** hay Enter. Game vẫn nhận mã chữ và số cũ, bỏ khoảng trắng và dấu gạch ngang khi dán. Hai máy nên mở cùng bản mới nhất.
4. Với AR, làm theo hướng dẫn quét bên dưới. Với ba chế độ còn lại, khách bấm **Sẵn sàng**. Chủ phòng bấm **Bắt đầu trận** khi mọi người đã sẵn sàng.

Phòng 2–4 người (AR 1vs1 cần đúng 2 người, AR 2vs2 cần đúng 4 người), có đếm ngược 3 giây. Mỗi trận tối đa 90 giây. Tất cả dùng súng ngắn, bắn thủ công, không nâng cấp, không EMP và không tính XP, nhiệm vụ hay điểm xếp hạng chơi đơn.

- **Thi điểm** có 15 đợt, mỗi đợt 6 giây. Mỗi người có cùng đội hình mục tiêu riêng và được nạp đầy đạn đầu đợt. Trúng được 10 điểm, phát kết liễu được 100 điểm.
- **PvP Online** có drone đại diện cho mỗi người chơi. Xoay hướng nhìn để điều khiển chuyển động ngang của drone mình, bắn vào drone có tên đối thủ. Khiên kéo dài 1,8 giây và hồi sau 10 giây. Hạ đối thủ được 1 điểm. Hồi sinh sau 3 giây và được bảo vệ 1 giây.
- **Hợp tác Co-op** có 6 đợt, mỗi đợt tối đa 12 giây. Cả đội chia sẻ mục tiêu và 100 máu căn cứ. Mỗi drone còn lại khi hết đợt gây 20 sát thương. Muốn thắng phải giữ căn cứ còn máu và hạ hết đợt cuối có trùm.

Phòng dùng Supabase Realtime Broadcast. Chủ phòng tính thời gian, điểm, sát thương và gửi trạng thái cho khách. Các máy dựng hình riêng theo góc nhìn của mình, không truyền hình camera. Phòng ẩn chỉ được loại khỏi danh sách, ai biết mã vẫn có thể vào. Chủ phòng công khai thông báo trên kênh dtp-open-rooms-v1 mỗi 4 giây khi còn chỗ. Phòng đầy hoặc đã bắt đầu sẽ ẩn khỏi danh sách. Khi chủ phòng rời, game gửi yêu cầu gỡ ngay. Nếu bị ngắt mạng, thông báo tự hết hạn sau khoảng 12 giây. Không lưu phòng trong cơ sở dữ liệu. Phòng không có máy chủ chống gian lận độc lập. Mở menu tạm dừng không dừng trận. Giữ tab chủ phòng hoạt động. Phòng đóng nếu chủ phòng rời đi, mất kết nối quá lâu hoặc trận đang diễn ra chỉ còn 1 người. Trong trận AR 2vs2, phòng đóng khi bất kỳ ai rời trận. Khi đang chờ, chủ phòng có thể ở lại đợi khách mới.

### PvP AR 1vs1

- Hai người đứng yên ở hai vị trí trong khu vực riêng, đủ sáng, không có người ngoài. Dùng Safari hoặc Chrome cập nhật và mở game qua HTTPS trên cả hai điện thoại.
- Chủ phòng chọn **PvP AR 1vs1**, tạo phòng và chia sẻ mã. Khách vào bằng mã. Mỗi người đọc và đánh dấu đồng ý, bấm **Bật camera và quét** rồi cấp quyền camera sau. Lần đầu mỗi máy tải khoảng 20 MB dữ liệu AI.
- Cầm máy bằng hai tay ở tư thế chơi bình thường, ngang ngực hoặc vai. Giữ vai và hông của bạn chơi trong hình, đặt chấm trắng vào giữa thân khoảng 3 giây. Hai người có thể quét đồng thời. Thanh tiến độ có thể bắt đầu lại nếu mất dấu hoặc có người khác trong khung.
- Kiểm tra đường viền xanh có đúng người, sau đó bấm **Đúng bạn chơi** trên mỗi máy. Nếu cần, bấm **Quét lại** trước khi xác nhận. Khi cả hai máy sẵn sàng, trận tự đếm ngược.
- Khi tâm ở trong khung thân màu cam, bấm **Bắn**. Mỗi phát trúng mất 12 trong 100 HP. Khung xanh dương báo khiên. Hạ đối thủ được 1 điểm. Khiên và hồi sinh giống PvP Online.
- AI xác định các khớp cơ thể. Game so sánh màu và độ tương phản ở các vùng áo, thêm phần trên của quần nếu thấy rõ, kết hợp vị trí và hướng di chuyển. Mẫu gốc giữ nguyên trong bộ nhớ máy, không dùng khuôn mặt, không gửi mẫu qua mạng và được xóa khi rời phòng hoặc kết thúc trận.
- Game dừng tính trúng nếu mất dấu hoặc trang phục không khớp. Sau khi bị che khuất ngắn, hệ thống thử tìm lại bạn chơi qua nhiều khung hình. Nếu mất dấu lâu, hai người khó phân biệt hoặc vừa tiếp tục sau khi tạm dừng, đưa tâm vào khung vàng và chỉ xác nhận khi đúng người.
- Chọn áo khác màu, tránh ngược sáng và dừng chơi nếu có người khác vào khu vực. Hệ thống không xác minh danh tính. Người mặc giống nhau, ảnh, màn hình hoặc thay đổi ánh sáng có thể gây nhầm lẫn. Nên dùng PvP Online khi chơi từ xa.
- MediaPipe xử lý hình ảnh trên từng máy. Game không ghi video, không gửi ảnh hoặc tọa độ cơ thể qua mạng. MediaPipe có thể gửi số liệu sử dụng và hiệu năng cho Google theo [thông báo của thư viện](vendor/pose-1.5/NOTICE). Rời phòng hoặc kết thúc trận sẽ tắt camera.

### PvP AR 2vs2

- Bốn người chơi trong khu vực riêng, đủ sáng, đứng ở bốn vị trí cố định. Dùng bốn điện thoại, bốn biệt danh và bốn áo dễ phân biệt. Nếu mặc màu theo đội, chọn các sắc độ hoặc họa tiết khác nhau trong mỗi đội. Game có thể nhầm trang phục tương tự, không xác minh danh tính.
- Tạo phòng **PvP AR 2vs2**. Mỗi người, kể cả chủ phòng, chọn **Xanh** hoặc **Đỏ**. Mỗi đội tối đa hai người. Trước khi quét, chạm đội còn chỗ để chuyển hoặc chạm lại đội đang chọn để nhường chỗ. Bỏ chọn hiển thị công khai nếu chỉ muốn mời bằng mã.
- Khi mỗi đội có hai người, cả bốn đồng ý và bật camera. Đội được khóa khi máy đầu tiên vào màn hình quét. Mỗi máy hiện tên người cần quét trong từng lượt. Hai người trong mỗi cặp hướng camera vào nhau, đưa vai và hông vào khung khoảng 3 giây, kiểm tra tên và bấm **Đúng bạn chơi**. Quét đồng đội trước, sau đó đến từng đối thủ. Cả phòng chờ đủ bốn xác nhận rồi mới chuyển lượt. Nếu xác nhận nhầm, rời phòng và vào lại trước khi trận bắt đầu để mọi người quét lại.
- Game so khớp ba mẫu trên từng máy. Không gửi mẫu hoặc hình ảnh lên kênh phòng. Khi nhiều người cùng xuất hiện, game chỉ tính trúng một vùng thân khớp rõ và nằm ở tâm. Khung xanh lá là đồng đội, khung đỏ là đối thủ. Tránh che khuất nhau, dừng chơi nếu có người ngoài vào khu vực.
- Mỗi người có 100 HP, mỗi phát trúng trừ 12 HP, khiên và hồi sinh như PvP Online. Không tính sát thương đồng đội. Mỗi lần hạ đối thủ được 1 điểm cho đội. Sau 90 giây, đội có tổng điểm cao hơn thắng, bằng điểm thì hòa.
- Nếu khách rời lúc quét, các máy xóa mẫu và chờ đủ đội hình để quét lại. Khi trận đã bắt đầu, mất người sẽ đóng trận. Rời phòng hay kết thúc trận đều đóng camera và xóa các mẫu.

### Bảo trì multiplayer

AR dùng [MediaPipe Pose Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker/web_js), gói @mediapipe/tasks-vision 1.5.0 và [mô hình Lite float16 v1](https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task) trong vendor/pose-1.5. Giữ nguyên LICENSE và NOTICE. Chạy **node --test tests/ar-camera.test.mjs tests/ar-match.test.mjs** để kiểm tra vùng trúng, đăng ký, so khớp trang phục và xử lý mất dấu.

Không cần SQL hoặc Supabase Auth mới. Nếu triển khai trên dự án khác, cấu hình URL và khóa publishable trong cả rooms.js và leaderboards.js. Dự án cần cho phép kênh Realtime công khai. Để đóng gói lại thư viện trong vendor, chạy:

```
npm install --no-save @supabase/realtime-js@2.121.0 esbuild
npx esbuild node_modules/@supabase/realtime-js/dist/module/index.js --bundle --format=esm --minify --target=es2021 --outfile=vendor/realtime.js
```

Giữ kèm giấy phép của realtime-js, Phoenix và tslib. Đổi phiên bản đường dẫn import nếu thay gói.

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
