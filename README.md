# Tarot · Lá & Trăng

Lá & Trăng là website Tarot tiếng Việt dành cho một lượt chiêm nghiệm bằng ba lá, với giao diện cho điện thoại và máy tính.

## Trải nghiệm

- **Rút 3 lá** bắt đầu lượt Tổng quan theo ba vị trí Quá khứ, Hiện tại và Tương lai.
- **Mình có một câu hỏi** cho phép chọn chủ đề Tổng quan, Tình cảm hoặc Công việc. Trình duyệt nhận diện mối băn khoăn để điều chỉnh gợi ý và xóa câu hỏi gốc khi bắt đầu trải.
- Lật theo thứ tự hoặc chọn bất kỳ lá nào để xem ảnh và lời giải theo vị trí, chiều xuôi hay ngược. Khi lá thứ ba lật xong, màn **Tổng kết ba lá** hiện ảnh và lời giải dưới từng lá. Các bước chuyển bằng hiệu ứng lật thẻ. Với tùy chọn giảm chuyển động của hệ điều hành, trang đổi màn ngay.
- Phần **Trải bài** kết nối ý nghĩa của cả ba lá với mối băn khoăn của người xem. Nút **Xem lại ba lá** mở lại đúng bộ bài đã rút.
- **Hỏi tiếp về lượt trải** mở ô nhập câu hỏi. **Xem câu trả lời** mở kết quả trong cùng tab. Trong lúc chờ, ba lá vừa rút lật qua lại lệch nhịp. Nếu bật giảm chuyển động, ba lá đứng yên. Khi có gợi ý, ảnh từng lá hiện bên cạnh lời giải. **Trò chuyện tiếp** đưa bạn về ô hỏi và giữ mạch trao đổi. Với câu hỏi cụ thể, khách có thể rút thêm một **lá làm rõ**. Trang dùng gợi ý có sẵn trên thiết bị khi dịch vụ trả lời chưa được cấu hình hoặc không phản hồi.

### Đường dẫn của lượt trải

1. `/` mở trang chủ. Chọn **Rút 3 lá** hoặc mở biểu mẫu bằng nút **Mình có một câu hỏi** ngay tại đây.
2. `/lat-bai` để lật hoặc xem lại các lá.
3. `/tong-ket` để đọc tổng kết của ba lá.
4. `/hoi-tiep` để nhập câu hỏi tiếp.
5. `/cau-tra-loi` để xem câu trả lời và trò chuyện tiếp.

Nút Quay lại và Tiến tới của trình duyệt dùng dữ liệu của lượt đang mở trong tab. Các đường dẫn chỉ chứa tên bước. Khi tải lại hoặc mở đường dẫn của một bước trong tab mới, trang đưa khách về trang chủ `/` để bắt đầu lượt mới. Đường dẫn cũ `/trai-bai` cũng dẫn về trang chủ.

## Chạy local trên Windows

Dùng JDK 21 và Node.js 24 hoặc 26 với npm. Đặt `JAVA_HOME` trỏ đến JDK 21. Ứng dụng dùng Spring Boot 4.2.0, Maven 3.9.16 qua Maven Wrapper, Next.js 16.5.1, React 19.3.1, TypeScript 5.9.3 và Tailwind CSS 4.3.5.

Mở hai terminal PowerShell từ thư mục gốc. Lần đầu, Maven Wrapper và npm tải các gói phụ thuộc. Việc rút bài và đọc lời giải có sẵn chạy trên máy. Phần hỏi tiếp kết nối tới Google khi máy chủ được cấu hình khóa Gemini. [Tài liệu Maven Wrapper](https://maven.apache.org/tools/wrapper/) · [Tài liệu cài đặt Next.js](https://nextjs.org/docs/app/getting-started/installation)

### Terminal 1 · Spring Boot trên cổng 8080

```powershell
Set-Location .\backend
.\mvnw.cmd spring-boot:run
```

### Terminal 2 · Next.js trên cổng 3000

```powershell
Set-Location .\frontend
npm.cmd ci
npm.cmd run dev
```

Mở [trang chủ Lá & Trăng](http://localhost:3000) để bắt đầu lượt trải. Dừng từng tiến trình bằng `Ctrl+C` trong terminal tương ứng. Để mở bản production local, dùng `npm.cmd run build` rồi `npm.cmd run start` trong `frontend`.

Route handler phía server của Next.js chuyển tiếp `/api/readings` đến `http://localhost:8080` theo mặc định. Khi chạy backend tại một origin khác, đặt `TAROT_API_ORIGIN` trong môi trường hoặc trong `frontend/.env.local` trước khi khởi động. `frontend/.env.example` liệt kê biến cần cấu hình. Bản mặc định dùng hai cổng local và các gói nhúng sẵn font tiếng Việt.

### Bật Gemini cho phần hỏi tiếp

Tạo API key ở [Google AI Studio](https://aistudio.google.com/api-keys). Mở hoặc tạo `frontend/.env.local` và điền `GEMINI_API_KEY` bằng khóa của bạn. `GEMINI_MODEL` là tùy chọn, mặc định `gemini-3.6-flash`. Khởi động lại Next.js để nạp cấu hình. Khóa chỉ dùng trong header của kết nối từ Next.js tới Google. [Hướng dẫn giữ khóa Gemini phía server](https://aistudio.google.com/docs/api-key#security)

```dotenv
GEMINI_API_KEY=
# GEMINI_MODEL=gemini-3.6-flash
```

Sau khi lật đủ ba lá, mở **Hỏi tiếp về lượt trải** rồi gửi câu hỏi bằng nút **Xem câu trả lời**. Khi tính năng máy chủ được cấu hình, Next.js gửi tới Google câu hỏi, chủ đề, các lá đã lật và tối đa ba lượt hỏi đáp gần nhất. Chi tiết về dữ liệu nằm trong mục **Quyền riêng tư** ở chân trang. [Điều khoản dữ liệu Gemini](https://aistudio.google.com/docs/terms#data-use-unpaid)

## Chạy trên host

Dockerfile ở thư mục gốc đóng gói Next.js và Spring Boot thành một web service. Next.js nghe trên `PORT` của host, mặc định `10000`. Spring Boot chỉ nhận kết nối nội bộ trên `127.0.0.1:8080`.

Trên Render, dùng môi trường Docker và đường dẫn kiểm tra sức khỏe `/`. Đặt `GEMINI_API_KEY` trong mục **Environment** của web service. Docker build dùng các tệp mã nguồn được liệt kê trong `.dockerignore`. Khóa được nạp vào Next.js khi service chạy. [Triển khai web service trên Render](https://render.com/docs/web-services)

## API và bộ bài

`POST /api/readings` nhận một trường `topic` với mã `GENERAL`, `LOVE` hoặc `WORK`. API trả về `readingId`, `topic`, đúng ba `cards` theo thứ tự trải, `summary` cho từng vị trí, `guidance` cho lời gợi ý chung và `guidanceParts` để trình duyệt điều chỉnh gợi ý theo mối băn khoăn của người xem. Mỗi lá có `id`, `nameVi`, `position`, `orientation`, `imagePath`, `interpretation` và `followUp` với hai trường `focus` và `movingOn` theo chiều đã rút. Chủ đề sai nhận HTTP 400 với mã `INVALID_TOPIC`. JSON sai hoặc chứa trường ngoài hợp đồng nhận HTTP 400 với mã `INVALID_REQUEST`. Phản hồi thành công và lỗi dữ liệu đặt `Cache-Control: no-store`.

`POST /api/readings/clarifier` nhận `readingId` và trả về `{ readingId, card }`. Spring Boot dành lá kế tiếp từ cùng bộ bài đã xáo và trả lại đúng lá đó nếu thử lại. Mã lượt nằm trong bộ nhớ tiến trình và có hiệu lực rút thêm tối đa hai giờ. Khi lượt trải đã hết hiệu lực hoặc Spring Boot đã khởi động lại, API trả HTTP 404 với mã `READING_EXPIRED`.

`POST /api/readings/follow-up` của Next.js nhận mã lượt, câu hỏi, bối cảnh hỏi đáp gần đây và trường `consent: true` khi khách gửi biểu mẫu. Next.js lấy các lá của lượt từ Spring Boot, rồi gọi Gemini bằng khóa máy chủ. API trả lời tiếng Việt gồm mở đầu, diễn giải từng lá, phần tổng hợp, các bước có thể thử và một câu tiếp nối khi cần. Nếu gọi Gemini thất bại, giao diện hiện lời gợi ý biên soạn.

```powershell
$body = @{ topic = 'GENERAL' } | ConvertTo-Json -Compress
Invoke-RestMethod -Uri 'http://localhost:3000/api/readings' -Method Post -ContentType 'application/json' -Body $body
```

Bộ bài có **78 lá** gồm 22 lá Ẩn chính và 56 lá Ẩn phụ. Bốn bộ Gậy, Cốc, Kiếm và Tiền có 14 lá mỗi bộ. Spring Boot rút ba lá khác nhau từ cả bộ. Mỗi lá có ảnh riêng, lời giải xuôi và ngược, cùng lời gợi mở theo vị trí của từng chủ đề. Tổng kết dùng cả ba lá vừa rút. Tải lại hay kết thúc sẽ xóa phiên đang xem.

## Bảo mật và dữ liệu

- Câu hỏi ban đầu được xử lý trong trình duyệt và xóa khi bắt đầu trải. Khi chuyển câu hỏi tiếp theo tới Google, Next.js lược bỏ một số dạng email, số điện thoại và mã định danh thường gặp. Lịch sử nằm trong bộ nhớ trình duyệt và được xóa khi kết thúc lượt hoặc rời trang. Ứng dụng không ghi câu hỏi hoặc câu trả lời vào cookie, web storage hay log.
- Giữ khóa dịch vụ trong môi trường phía server hoặc kho bí mật. Git bỏ qua các tệp `.env*` thật và một số định dạng khóa riêng. Thư mục `public` dành cho tài sản hiển thị. Next.js từ chối cấu hình có tệp bí mật trong đó hoặc biến `NEXT_PUBLIC_` có tên khóa, token hay mật khẩu. [Biến môi trường của Next.js](https://nextjs.org/docs/app/guides/environment-variables)
- Bản production dùng CSP có nonce cho JavaScript và tắt source map trình duyệt. Thông báo lỗi từ API dùng mã cố định. API lọc trường gửi đến Spring Boot và trường trả kết quả. [CSP của Next.js](https://nextjs.org/docs/app/guides/content-security-policy)
- API rút bài nhận tối đa 1 KiB JSON và giới hạn 60 lượt gọi hợp lệ mỗi phút trên mỗi tiến trình Next.js. API Gemini nhận tối đa 32 KiB. Mỗi phút, API nhận tối đa 5 câu hỏi cho một lượt trải và 15 câu hỏi trên một tiến trình. Cổng public cần HTTPS và hạn mức tại reverse proxy hoặc nền tảng triển khai, đặc biệt khi chạy nhiều tiến trình. [OWASP API4](https://api-security.owasp.org/editions/2023/en/0xa4-unrestricted-resource-consumption/)

## Cây thư mục

```text
frontend/
  src/app/                Trang chủ, trang trải bài, layout và CSS
  src/features/reading/   Chọn chủ đề, bàn bài, lời giải và tổng kết
  src/lib/readings.ts     Hợp đồng và client HTTP
  public/art/             Hình minh họa trang chủ
  public/cards/           Mặt lưng chung và 78 mặt bài WebP
  package-lock.json
backend/
  .mvn/wrapper/
  mvnw.cmd
  pom.xml
  src/main/java/vn/latrang/tarot/
    deck/                 Nạp bộ bài
    reading/              Controller, DTO và quy tắc rút bài
  src/main/resources/deck/cards.vi.json
  src/test/java/vn/latrang/tarot/ReadingApiTest.java
README.md
```

## Kiểm tra đã chạy

### Backend

Từ `backend`, chạy `.\mvnw.cmd test`. Kiểm thử xác nhận đủ 78 mã lá với lời giải và gợi ý hỏi tiếp cho cả hai chiều, quy tắc rút ba lá khác nhau, thứ tự cho cả ba chủ đề, tổng kết, mã lỗi 400 và tiêu đề `no-store`.

### Frontend

Từ `frontend`, chạy `npm.cmd ci`, sau đó chạy `npm.cmd run typecheck`, `npm.cmd run lint` và `npm.cmd run build`.

### Trình duyệt

Mở Network trong Chromium và đi qua cả hai nhánh trên mobile và desktop. Bấm đúp nút rút tạo một POST có đúng `topic`. Đối chiếu từng lá hiển thị với phản hồi của Spring Boot. Sau khi lá thứ ba lật xong, kiểm tra đường dẫn chuyển sang `/tong-ket`. Dùng nút Quay lại và Tiến tới của trình duyệt giữa bàn lật bài, tổng kết và các bước hỏi tiếp. Dùng **Xem lại ba lá** để đối chiếu lá đầu và xác nhận số request rút bài vẫn giữ nguyên. Thử lật bằng Enter hoặc Space và thử lại với chế độ giảm chuyển động. Khi kết thúc rồi rút lại, kiểm tra lượt mới có `readingId` khác, câu hỏi trống và bàn bài bắt đầu ở 0/3.

Khi chạy thiếu khóa API, sau khi lật đủ ba lá, thử tâm sự “Mình vẫn nhớ người ấy quá”, rồi trả lời “mỗi ngày” và “vào buổi tối”. Lời gợi ý bám vào chi tiết mới và đúng chiều của ba lá đã lật. Hỏi “Tối nay mình nên làm gì khi lại muốn nhắn cho người ấy?” để kiểm tra tùy chọn **Rút 1 lá làm rõ**. Network chỉ có thêm một POST với mã lượt trải sau khi bấm rút thêm. Lá làm rõ có mã khác ba lá ban đầu và có thể được hỏi lại trong cùng lượt.

Khi có khóa API, kiểm tra Network lúc nhập câu hỏi và lúc bấm **Xem câu trả lời**. Trình duyệt chỉ gửi câu hỏi tới `/api/readings/follow-up` trên cùng origin khi gửi biểu mẫu. Kết quả hiện trong cùng tab. Đối chiếu hình, chiều và lời giải từng lá rồi bấm **Trò chuyện tiếp** để thử gửi câu hỏi thứ hai trong cùng lượt. Nếu xử lý lỗi hoặc hết thời gian chờ, trang dùng gợi ý có sẵn.

Dùng phản hồi mô phỏng có độ trễ để kiểm tra ba lá lật lệch nhịp trong lúc chờ. Bật chế độ giảm chuyển động để kiểm tra ba lá đứng yên. Ở cả hai chế độ, hoạt ảnh chờ nhường chỗ cho lời giải khi có phản hồi.

Dừng Spring Boot để kiểm tra trạng thái lỗi. Sau khi chạy lại backend, bấm **Thử lại** để nhận ba lá với cùng chủ đề.

## Hình minh họa

Ảnh trang chủ, mặt lưng và 78 mặt bài được tạo bằng ImageGen tích hợp. Bản WebP lưu ở `frontend/public/art/deck.webp` và `frontend/public/cards/`. Các mặt bài dùng cùng phong cách tranh khắc đồng, với sắc đồng ấm cho Gậy, xanh thủy sắc cho Cốc, lam xám cho Kiếm và xanh ô liu cho Tiền. Trình duyệt chỉ tải mặt bài khi lật lá đó. Font Playfair Display và Be Vietnam Pro được đóng gói với frontend.

<details>
<summary>Prompt tạo hình</summary>

**Bộ bài trên trang chủ**

> Use case: product-mockup. Generate a single square decorative hero image for the Vietnamese Tarot website Lá & Trăng. Beautiful dark and tactile still-life of exactly three actual antique tarot cards in a close, centered fan, viewed almost flat from above, all edges within the frame. The large central card is upright and shows carefully engraved gold crescent moon with a few pinpoint stars above a rocky terraced mountain landscape, starlit sky, plum-black ink and muted antique gold intaglio lines. Two slightly angled cards behind have distinct subtle old gold botanical geometry and simple gold borders on dark plum covers. True layered paper and fine shadow, richly textured printmaking, small worn details. Background uniform very dark black plum #191622 with a subtle circular warm glow, a softly visible old circular celestial chart etching around the fan, tiny star marks, and very quiet understated botanical flourishes in outer corners. Minimal, high-end collector's deck with generous breathing room at edges. Rich warm brass highlights, no bright orange, no lavender text. Sharp purposeful details around the cards, softened edges blending into dark purple. The principal arrangement occupies the inner 73% of the square. No text, lettering, numerals or watermark anywhere.

**Mặt lưng**

> Use case: illustration-story. The back of one Tarot card. Center a single large embossed antique gold crescent surrounded by a sparse ring of tiny stars. Two fine botanical sprigs curve upward symmetrically from its base. A fine double-line rectangular frame with a tiny star at each end. Background is softly mottled dark plum-black paper #231b2e; linework in muted antique gold #d8b879. Luminous but understated. Clean, elegant ink engraving with very fine stipple. There is a little empty space above and below the motif. Portrait 2:3. The real printed artwork must be flat, orthographic and continue edge to edge of the entire canvas. No card mockup, no perspective, no background surrounding the card, no empty margins outside the artwork, no text or numerals.

**Sáu mặt bài**

> Use case: illustration-story. Paint one standalone major arcana Tarot face for the Lá & Trăng deck. [Motif] Hand-printed antique botanical and celestial copperplate engraving with fine hatch marks, lightly grained ink and restrained vintage color. Portrait format 2:3. Flat full-bleed image artwork, no decorative border, preserve the subject in the middle 78 percent of the width so it survives a very slight portrait crop. Large legible silhouettes with room to breathe, exquisite engraved detail, grounded vintage collectible feel. A few subtle stars or flecks of paper only as appropriate to the subject. No mockup, no photorealism, no letters, words, numerals, logos, or watermark anywhere.

- Mặt Trăng — An oversized ivory moon reflected in a winding river, between two distant steep mountains and dark reeds. Clouds and stars overhead. Midnight ink blue and muted cool silver with soft antique gold linework. Quiet mystery.
- Ngôi Sao — A shining eight-pointed gold star above a spring. Below, a small robed, kneeling figure pours water from a low pitcher into the spring, with reeds, faint concentric ripples and an open meadow. Muted sage green and cyan-tinted midnight ink with antique gold linework. A clear, hopeful light.
- Mặt Trời — A radiant antique golden sun with a single disc and long etched rays over a field of two large sunflowers and distant low hills. Ochre, honey, warm parchment and brown ink with true gold detailing. The open joy of morning.
- Ẩn Sĩ — A solitary cloaked traveler on a high rocky pass, face mostly in shadow, holding up a small bright lantern on the left against a far mountain range seen in dusk. Dusky gray plum with old gold hatch marks. Intimacy, stillness, a light just ahead.
- Sức Mạnh — A calm figure in a muted rust red robe gently rests one hand against a regal golden lion, surrounded by dry meadow and low hills. No aggression, both face subtly toward each other. Earthy red and parchment, elegant antique gold contour lines. Compassionate resolve.
- Tiết Chế — A pair of ornate gold goblets with a clear ribbon of water flowing from one to the other, encircled by ripples and two slender iris stems. A gentle gold halo behind them, open muted deep teal background. Grace and balance.

</details>
