# Lá & Trăng · Hướng dẫn làm việc trong repo

Đây là website Tarot tiếng Việt. Khách có thể rút ba lá ngay hoặc đặt một câu hỏi trước khi rút. Thiết kế cho điện thoại trước. Một lượt xem hoàn chỉnh quan trọng hơn số lượng màn hình.

## Ranh giới của giai đoạn đầu

Trang có nội dung Tarot biên soạn sẵn và chạy local với Next.js và Spring Boot. Phần hỏi tiếp dùng Gemini phía máy chủ khi có khóa API và dùng gợi ý trên thiết bị khi dịch vụ chưa sẵn sàng. Tài khoản, PostgreSQL, thanh toán và triển khai công khai thuộc giai đoạn riêng.

## Bố cục repo

Dùng cấu trúc dưới đây cho repo mới. Nếu đã có code, đọc hướng dẫn hiện có và giữ lại những phần tương đương.

```text
frontend/
  src/app/                          Trang chủ, trang trải bài, layout và CSS chung
  src/features/reading/             Bàn bài, tương tác lật, câu hỏi, phần đọc kết quả
  src/lib/readings.ts               Client HTTP và kiểu dữ liệu trả về
  public/cards/                     Mặt lưng dùng chung và hình từng lá mẫu
  package.json
backend/
  src/main/java/vn/latrang/tarot/
    TarotApplication.java
    reading/                        Controller, service rút bài và DTO
    deck/                           Nạp bộ bài và nghĩa tiếng Việt từ resources
  src/main/resources/
    deck/cards.vi.json
  src/test/java/vn/latrang/tarot/    Kiểm thử quy tắc rút bài
  pom.xml
README.md                           Cách chạy, kiểm tra và phạm vi bản mẫu
```

Frontend dùng Next.js App Router, TypeScript và Tailwind CSS. Chỉ đưa phần có tương tác sang client component. Backend dùng Java 21, Spring Boot, Maven Wrapper. Spring Boot là nơi duy nhất quyết định lá nào được rút, thứ tự, vị trí và chiều lá. Trình duyệt gọi API cùng origin. Route handler phía máy chủ của Next.js chuyển tiếp mã chủ đề tới backend qua biến môi trường riêng, mặc định http://localhost:8080. Không nhân đôi logic rút bài ở frontend. Chọn các phiên bản ổn định tương thích với toolchain và ghi phiên bản thực dùng vào README.

## Nhận diện và giọng văn

- Nền mận đậm #191622, chữ ngà #F2E8D5, vàng nhạt #D8B879 dành cho nét khắc và hành động chính. Mặt lưng có trăng khuyết, nhành lá, khung đôi mảnh. Giữ mặt bài đủ thoáng để tranh là điểm nhìn đầu tiên.
- Dùng Playfair Display cho tiêu đề, Be Vietnam Pro cho phần đọc nếu có font cục bộ hỗ trợ tiếng Việt. Có fallback serif và sans-serif. Build và mở trang được khi thiếu dịch vụ font bên ngoài.
- Trên desktop, đặt bàn bài giữa màn hình. Trên mobile, ba lá đứng cùng hàng, nhãn ngay bên dưới, lời giải chiếm trọn chiều rộng. Duy trì tỷ lệ lá khoảng 2:3.5. Chỉ tải mặt lưng chung và ảnh của các lá khách đã rút.
- Lời thoại ngắn, xưng “mình – bạn”. Ví dụ mở đầu “Hôm nay bạn muốn nhìn rõ điều gì?”. Tránh thuật ngữ mô hình trên giao diện trải bài, tránh tự nhận có người đang trực, trạng thái giả “reader đang gõ”, cam kết tiên đoán hoặc bịa chi tiết khách chưa kể.
- Dùng button thực cho hành động lật, hỗ trợ Tab, Enter, Space và focus rõ. Lá úp chỉ công bố vị trí cho trình đọc màn hình. Sau khi lật mới đọc tên và chiều. Tôn trọng prefers-reduced-motion.

## Dữ liệu khách

Trình duyệt nhận diện mối băn khoăn trong câu hỏi ban đầu và xóa nội dung gốc khi bắt đầu lượt xem hoặc rời trang. Khi rút bài, máy chủ chỉ nhận mã chủ đề. Trang **Quyền riêng tư** giải thích dữ liệu gửi tới Google. Máy chủ Next.js nhận câu hỏi, mã lượt trải và tối đa ba lượt hỏi đáp gần nhất khi người xem gửi biểu mẫu. Máy chủ lấy dữ liệu lá từ Spring Boot trước khi gửi bối cảnh cần thiết tới Google. Khóa dùng biến môi trường riêng của Next.js.

Giữ lịch sử hỏi đáp trong bộ nhớ của phiên xem và hiển thị kết quả ở bước tiếp theo trong cùng tab. Xóa lịch sử khi kết thúc lượt hoặc rời trang. Không đưa câu hỏi hoặc lời giải vào URL, cookie, web storage, analytics, công cụ quay lại phiên hay log. Chỉ dùng câu chuyện giả trong fixture và kiểm thử.

## Quy ước bàn giao

Giữ controller mỏng, tách dữ liệu lá khỏi UI, dùng DTO có tên rõ. Chỉ tạo thư mục, component và dependency thực sự dùng. Ghi lệnh chạy cho Windows PowerShell, cả thư mục cần đứng và địa chỉ truy cập. Báo chính xác lệnh đã chạy, kết quả, và phần chưa kiểm tra được.
