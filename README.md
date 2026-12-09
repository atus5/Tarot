# Tarot · Lá & Trăng

Lá & Trăng là website Tarot tiếng Việt dành cho một lượt chiêm nghiệm bằng ba lá, với giao diện cho điện thoại và máy tính.

## Trải nghiệm

- **Rút 3 lá** bắt đầu lượt Tổng quan theo ba vị trí Quá khứ, Hiện tại và Tương lai.
- **Mình có một câu hỏi** cho phép chọn chủ đề Tổng quan, Tình cảm hoặc Công việc. Trình duyệt nhận diện mối băn khoăn để điều chỉnh gợi ý và xóa câu hỏi gốc khi bắt đầu trải.
- Lật bài theo thứ tự hoặc chọn bất kỳ lá nào. Mỗi lá có hình minh họa và lời giải theo chiều xuôi, chiều ngược và vị trí. Sau lá thứ ba, phần tổng kết hiện cùng một gợi ý hành động kết nối cả lượt trải.
- **Hỏi tiếp về lượt trải** xuất hiện sau khi lật đủ ba lá. Bạn có thể hỏi về một lá hoặc bước tiếp theo. Với câu hỏi về chuyện buông bỏ, trang nối lời an ủi với ý nghĩa của từng lá theo chiều đã lật rồi gợi một việc nhỏ có thể làm. Phần này dùng lại lượt trải hiện tại.

## Chạy local trên Windows

Dùng JDK 21 và Node.js 24 hoặc 26 với npm. Đặt `JAVA_HOME` trỏ đến JDK 21. Ứng dụng dùng Spring Boot 4.2.0, Maven 3.9.16 qua Maven Wrapper, Next.js 16.5.1, React 19.3.1, TypeScript 5.9.3 và Tailwind CSS 4.3.5.

Mở hai terminal PowerShell từ thư mục gốc. Lần đầu, Maven Wrapper và npm tải các gói phụ thuộc. Sau khi cài gói, lượt trải chạy hoàn toàn trên máy. [Tài liệu Maven Wrapper](https://maven.apache.org/tools/wrapper/) · [Tài liệu cài đặt Next.js](https://nextjs.org/docs/app/getting-started/installation)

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

Mở [trang chủ Lá & Trăng](http://localhost:3000) hoặc [mở thẳng biểu mẫu trải bài](http://localhost:3000/trai-bai). Dừng từng tiến trình bằng `Ctrl+C` trong terminal tương ứng. Để mở bản production local, dùng `npm.cmd run build` rồi `npm.cmd run start` trong `frontend`.

Route handler phía server của Next.js chuyển tiếp `/api/readings` đến `http://localhost:8080` theo mặc định. Khi chạy backend tại một origin khác, đặt `TAROT_API_ORIGIN` trong môi trường hoặc trong `frontend/.env.local` trước khi khởi động. `frontend/.env.example` liệt kê biến cần cấu hình. Bản mặc định dùng hai cổng local và các gói nhúng sẵn font tiếng Việt.

## API và bộ bài

`POST /api/readings` nhận một trường `topic` với mã `GENERAL`, `LOVE` hoặc `WORK`. API trả về `readingId`, `topic`, đúng ba `cards` theo thứ tự trải, `summary` cho từng vị trí, `guidance` cho lời gợi ý chung và `guidanceParts` để trình duyệt điều chỉnh gợi ý theo mối băn khoăn của người xem. Mỗi lá có `id`, `nameVi`, `position`, `orientation`, `imagePath`, `interpretation` và `followUp` với hai trường `focus` và `movingOn` theo chiều đã rút. Chủ đề sai nhận HTTP 400 với mã `INVALID_TOPIC`. JSON sai hoặc chứa trường ngoài hợp đồng nhận HTTP 400 với mã `INVALID_REQUEST`. Phản hồi thành công và lỗi dữ liệu đặt `Cache-Control: no-store`.

```powershell
$body = @{ topic = 'GENERAL' } | ConvertTo-Json -Compress
Invoke-RestMethod -Uri 'http://localhost:3000/api/readings' -Method Post -ContentType 'application/json' -Body $body
```

Bộ bài có **78 lá** gồm 22 lá Ẩn chính và 56 lá Ẩn phụ. Bốn bộ Gậy, Cốc, Kiếm và Tiền có 14 lá mỗi bộ. Spring Boot rút ba lá khác nhau từ cả bộ. Mỗi lá có ảnh riêng, lời giải xuôi và ngược, cùng lời gợi mở theo vị trí của từng chủ đề. Tổng kết dùng cả ba lá vừa rút. Tải lại hay kết thúc sẽ xóa phiên đang xem.

## Bảo mật và dữ liệu

- Trình duyệt chọn lời gợi ý biên soạn sẵn theo ý hỏi và ba lá của lượt trải. Câu hỏi ban đầu được xóa khỏi ô nhập khi bắt đầu trải. Câu hỏi tiếp theo được xóa sau khi bấm xem gợi ý. Máy chủ chỉ nhận mã chủ đề lúc rút bài. Câu hỏi ngoài các tình huống nhận diện được dùng lời gợi ý chung của lượt trải.
- Giữ khóa dịch vụ trong môi trường phía server hoặc kho bí mật. Git bỏ qua các tệp `.env*` thật và một số định dạng khóa riêng. Thư mục `public` dành cho tài sản hiển thị. Next.js từ chối cấu hình có tệp bí mật trong đó hoặc biến `NEXT_PUBLIC_` có tên khóa, token hay mật khẩu. [Biến môi trường của Next.js](https://nextjs.org/docs/app/guides/environment-variables)
- Bản production dùng CSP có nonce cho JavaScript và tắt source map trình duyệt. Thông báo lỗi từ API dùng mã cố định. API chỉ chuyển tiếp mã chủ đề và chọn các trường cần dùng khi trả kết quả. [CSP của Next.js](https://nextjs.org/docs/app/guides/content-security-policy)
- API giới hạn JSON đầu vào ở 1 KiB và 60 lượt gọi hợp lệ/phút trên mỗi tiến trình Next.js. Cổng public cần HTTPS và hạn mức tại reverse proxy hoặc nền tảng triển khai, đặc biệt khi chạy nhiều tiến trình. [OWASP API4](https://api-security.owasp.org/editions/2023/en/0xa4-unrestricted-resource-consumption/)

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

Mở Network trong Chromium và đi qua cả hai nhánh ở độ rộng desktop hoặc mobile. Bấm đúp nút rút tạo một POST có đúng `topic`. Đối chiếu từng lá hiển thị với response của Spring Boot. Lật đủ ba lá và xem lại lá đầu tạo 0 POST mới. Khi kết thúc rồi rút lại, lượt mới có `readingId` khác, câu hỏi trống và bàn bài bắt đầu ở 0/3.

Sau khi lật đủ ba lá, hỏi “Làm sao để quên một người?” rồi hỏi “Giờ mình nên làm gì trước?”. Kiểm tra gợi ý bám vào chuyện buông bỏ và đúng chiều của ba lá đã lật. Hai câu hỏi được xử lý trong trình duyệt, số request rút bài giữ nguyên.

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
