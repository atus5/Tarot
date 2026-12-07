# Prompt dựng khung Lá & Trăng

Đọc file Agent.md ở gốc repo trước khi sửa code. Hãy thực hiện trực tiếp giai đoạn đầu trong workspace hiện tại, từ khởi tạo đến chạy thử. Mục tiêu là tôi mở web trên Windows, đi hết một lượt trải bài bằng chuột hoặc bàn phím, và nhìn thấy giao diện hoàn chỉnh ở cả điện thoại lẫn desktop. Nếu repo đã có code, kiểm tra trước và tích hợp vào cấu trúc sẵn có.

## 1. Dựng trải nghiệm khách

- Trang chủ (/) có logo chữ “Lá & Trăng”, một hình minh họa bộ bài, tiêu đề “Hôm nay bạn muốn nhìn rõ điều gì?” và hai lựa chọn “Xem tổng quan” / “Mình có một câu hỏi”. Dùng hình minh họa cục bộ. Không thêm menu hoặc nút dẫn tới trang chưa làm.
- Trang trải bài (/trai-bai) mở trực tiếp được. Với lựa chọn tổng quan, bắt đầu rút ngay. Với lựa chọn có câu hỏi, hiện ô nhập tùy chọn và lựa chọn chủ đề Tổng quan, Tình cảm, Công việc. Hiển thị rõ câu hỏi ở trên thiết bị. Khách nhấn “Trải 3 lá” để tiếp tục. Dựng được nhánh này mà không gửi câu hỏi tự do đến máy chủ.
- Bàn bài có ba lá úp, cùng một mặt lưng minh họa nét khắc. Bên dưới mỗi lá là vị trí do API trả về. Có thể chạm một lá bất kỳ hoặc dùng nút “Lật lá đầu tiên”, sau đó là “Lật lá tiếp theo” để mở lá úp đầu tiên còn lại. Lật bằng CSS khoảng 350 ms. Chỉ hình minh họa xoay khi lá ngược, chữ luôn đọc thẳng.
- Khi mở một lá, hiện tên, chiều xuôi/ngược và lời giải tại vùng bên dưới. Khi đủ ba lá, cho đọc tổng kết và chọn lại từng lá đã mở. Nút “Kết thúc lượt xem” xóa câu hỏi và kết quả, đưa về trang chủ. Giữ nút lật ổn định để tránh chạm nhầm trên mobile.
- Bám màu, font, quyền riêng tư và giọng văn trong Agent.md. Nếu có ảnh tham chiếu “Lá & Trăng” kèm theo, dùng nó cho bố cục bàn bài. Tự tạo mặt lưng và hình mẫu nhất quán nếu repo thiếu asset. Giao một giao diện có hình thật sự hiển thị, không để lại khung ảnh hỏng hay lời nhắc thay ảnh.
- Chăm chút ba trạng thái khách nhìn thấy lúc có vấn đề: nút đang rút và bị khóa khi chờ, lỗi kết nối với nút “Thử lại”, lỗi ảnh với tên lá vẫn đọc được. Kiểm tra mobile 390 px và desktop 1440 px, gồm cả lúc đã hiện lời giải.

## 2. Nối UI với API ngay trong bản khung

Tạo POST /api/readings ở Spring Boot. Next.js chỉ chuyển tiếp tới backend. Thống nhất hợp đồng dữ liệu trước khi viết UI.

Request chỉ có một trường, ví dụ `{"topic":"GENERAL"}`. Các mã hợp lệ là GENERAL, LOVE, WORK. Response gồm readingId, topic, cards và summary. cards luôn có đúng ba phần tử theo thứ tự trải. Mỗi phần tử có id, nameVi, position, orientation (UPRIGHT hoặc REVERSED), imagePath và interpretation. imagePath là đường dẫn công khai của frontend, ví dụ /cards/temperance.webp nếu file đó thực sự tồn tại. Trả HTTP 400 với mã lỗi dễ xử lý khi chủ đề không hợp lệ. Dùng Cache-Control: no-store cho API lượt xem.

Dùng ít nhất sáu lá mẫu với nội dung tiếng Việt riêng cho hai chiều. Dữ liệu nguồn đặt ở backend. Với chủ đề tổng quan dùng “Quá khứ / Hiện tại / Tương lai”. Với tình cảm và công việc chọn bộ vị trí phù hợp, ví dụ “Điều bạn mong muốn / Điều cần làm rõ / Bước tiếp theo”. Ghép nghĩa của lá với vị trí bằng nội dung viết sẵn để hai vị trí khác nhau cho hai cách đọc khác nhau. Tổng kết dùng đúng các lá trong lượt xem. Ghi số lá mẫu thực tế ở README.

Một lần bấm trải chỉ tạo một request. Phòng bấm đúp và việc effect chạy lại trong môi trường dev. Lật từng lá hoặc xem lại kết quả không tạo lượt rút mới. Khi reload, cho bắt đầu phiên mới với ô câu hỏi trống. Nếu khách kết thúc khi request đang chờ, bỏ phản hồi muộn của phiên cũ.

## 3. Chạy và kiểm tra

1. Từ repo sạch, hướng dẫn chạy hai terminal PowerShell trong README. Backend chạy bằng Maven Wrapper trên cổng 8080, frontend dùng một package manager có lockfile và chạy trên cổng 3000. Liệt kê phiên bản Node, JDK và biến cấu hình thực sự cần thiết.
2. Chạy test backend cho trường hợp rút đúng ba lá không trùng và dữ liệu chủ đề không hợp lệ. Chạy typecheck, lint và production build cho frontend bằng script thực sự có trong package.json.
3. Khởi động hai ứng dụng, gọi thử endpoint và đi qua cả hai luồng. Nếu có trình duyệt kiểm thử, xác nhận nút lật hoạt động, layout không tràn ngang, thông báo lỗi hiện khi backend dừng và nút thử lại hoạt động khi backend trở lại.
4. Với nhánh đặt câu hỏi, nhập chuỗi giả TAROT-UI-TEST-913. Kiểm tra trong Network rằng request chỉ có topic. Xác nhận kết thúc phiên sẽ xóa câu hỏi trên giao diện. Không ghi câu hỏi vào log để phục vụ bài test.
5. Bàn giao cây thư mục rút gọn, hai lệnh khởi động, kết quả kiểm tra và phần còn dùng dữ liệu mẫu. Nếu môi trường thiếu công cụ khiến một phép kiểm chưa chạy được, ghi đúng giới hạn đó. Dừng sau khung chạy local. Chưa kết nối Gemini, tạo database hoặc deploy.
