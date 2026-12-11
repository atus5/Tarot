# Tarot · Lá & Trăng

Lá & Trăng là website Tarot tiếng Việt dành cho một lượt chiêm nghiệm, với giao diện cho điện thoại và máy tính.

Dùng thử tại [Lá & Trăng trên Render](https://la-va-trang.onrender.com/).

## Trải nghiệm

- **Rút 3 lá** bắt đầu lượt Tổng quan theo ba vị trí Quá khứ, Hiện tại và Tương lai.
- **Nhạc nền** tự phát khi mở trang. Nếu trình duyệt yêu cầu tương tác, nhạc bắt đầu sau lần bấm hoặc chạm đầu tiên. Nút ở đầu trang cho phép tạm dừng và phát tiếp. Lựa chọn tạm dừng được giữ trong tab, và nhạc đang phát tiếp tục qua các bước của lượt trải.
- **Chọn kiểu trải bài** có ba lựa chọn: **Một lá** gợi điều cần để ý, **Ba lá** đọc theo ba vị trí của chủ đề, **Nhịp tuần** đọc chủ đề của tuần, cơ hội, thử thách và điều nên ưu tiên.
- **Mình có một câu hỏi** cho phép chọn kiểu trải và chủ đề Tổng quan, Tình cảm hoặc Công việc. Trình duyệt nhận diện mối băn khoăn để điều chỉnh gợi ý và xóa câu hỏi gốc khi bắt đầu trải.
- Hệ thống chia sẵn các lá úp vào đúng vị trí. Chọn trực tiếp lá muốn lật hoặc dùng nút lật lần lượt hay **Lật tất cả**. Bàn bài và tổng kết hiển thị thứ tự lật bên cạnh thông tin từng lá. Khi lật xong, màn tổng kết hiện ảnh và lời giải theo vị trí trải bài. Các bước chuyển bằng hiệu ứng lật thẻ. Với tùy chọn giảm chuyển động của hệ điều hành, trang đổi màn ngay.
- Phần **Trải bài** kết nối các lá với mối băn khoăn của người xem. Nút **Xem lại** mở lại đúng những lá đã rút.
- Trên màn hình nhỏ, nút lật nằm sát bàn bài. Tổng kết và câu trả lời đặt ảnh cạnh tên lá, với lời giải trải hết chiều ngang bên dưới.
- **Hỏi tiếp về lượt trải** mở ô nhập câu hỏi. **Xem câu trả lời** mở kết quả trong cùng tab. Trong lúc chờ, màn hình hiển thị số lá đã lật và lần lượt lật từng lá của lượt này, gồm cả các lá làm rõ. Khi bật giảm chuyển động, các lá hiện mặt trước theo đúng chiều đã rút. Bên dưới lời gợi ý, mục **Hiểu rõ hơn chuyện của bạn** giải thích điều đang vướng bằng từ ngữ đời thường. Ảnh từng lá hiện bên cạnh lời giải. **Trò chuyện tiếp** đưa bạn về ô hỏi và giữ mạch trao đổi. Trang dùng gợi ý có sẵn trên thiết bị khi dịch vụ trả lời chưa được cấu hình hoặc không phản hồi.
- Nhắn **“Mình muốn bốc thêm hai lá”** để xem bộ bài tráo rồi xòe năm vị trí úp. Khi chọn đủ, các lá lật ra và giữ mặt trước hai giây trước khi mở lời giải. Kiểu **Một lá** cho bốc thêm một lá, **Ba lá** và **Nhịp tuần** cho bốc thêm tối đa ba lá mỗi lượt. Khi yêu cầu vượt phần còn lại, trang báo số lá còn bốc được. Với lệnh bốc thêm, lịch sử hỏi đáp chỉ ghi số lá yêu cầu, tên và chiều những lá đã mở.

### Đường dẫn của lượt trải

1. `/` mở trang chủ. Chọn **Rút 3 lá** hoặc mở biểu mẫu bằng **Mình có một câu hỏi** hay một mục trong **Chọn kiểu trải bài**.
2. `/lat-bai` để lật hoặc xem lại các lá.
3. `/tong-ket` để đọc tổng kết của lượt trải.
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

Sau khi lật xong, mở **Hỏi tiếp về lượt trải** rồi gửi câu hỏi bằng nút **Xem câu trả lời**. Khi tính năng máy chủ được cấu hình, Next.js gửi tới Google câu hỏi, chủ đề, kiểu trải, các lá đã lật và tối đa ba lượt hỏi đáp gần nhất. Chi tiết về dữ liệu nằm trong mục **Quyền riêng tư** ở chân trang. [Điều khoản dữ liệu Gemini](https://aistudio.google.com/docs/terms#data-use-unpaid)

## Chạy trên host

Dockerfile ở thư mục gốc đóng gói Next.js và Spring Boot thành một web service. Next.js nghe trên `PORT` của host, mặc định `10000`. Spring Boot chỉ nhận kết nối nội bộ trên `127.0.0.1:8080`.

Trên Render, dùng môi trường Docker và đường dẫn kiểm tra sức khỏe `/`. Đặt `GEMINI_API_KEY` trong mục **Environment** của web service. Docker build dùng các tệp mã nguồn được liệt kê trong `.dockerignore`. Khóa được nạp vào Next.js khi service chạy. [Triển khai web service trên Render](https://render.com/docs/web-services)

Render Free cho web service ngủ sau 15 phút không có truy cập. Lượt truy cập kế tiếp đánh thức dịch vụ. Vì Spring Boot giữ lượt trải trong RAM, khi tiến trình được khởi động lại, khách cần bắt đầu lượt mới để bốc thêm lá. [Giới hạn Render Free](https://render.com/docs/free)

Với bản dùng thử cần chạy liên tục, Northflank Sandbox có dịch vụ Docker miễn phí luôn bật và yêu cầu phương thức thanh toán để xác minh. Có thể dùng Dockerfile ở thư mục gốc, một instance, cổng HTTP công khai `10000` và đặt `GEMINI_API_KEY` trong biến môi trường lúc chạy. Northflank xếp Sandbox vào gói thử nghiệm. Chi phí sử dụng API Gemini phụ thuộc vào gói của khóa. [Northflank Sandbox](https://northflank.com/pricing) · [Phạm vi gói miễn phí](https://northflank.com/docs/v1/application/billing/pricing-on-northflank) · [Giá Gemini API](https://ai.google.dev/gemini-api/docs/pricing)

## API và bộ bài

`POST /api/readings` nhận `topic` (`GENERAL`, `LOVE` hoặc `WORK`) và `spread` tùy chọn (`ONE`, `THREE` hoặc `WEEKLY`). Nếu thiếu `spread`, API dùng `THREE`. API trả về `readingId`, `topic`, `spread`, 1, 3 hoặc 4 `cards` theo thứ tự vị trí, `summary` và `guidance`. Lượt `THREE` có thêm `guidanceParts` để trình duyệt điều chỉnh gợi ý theo mối băn khoăn của người xem. Mỗi lá có `id`, `nameVi`, `position`, `orientation`, `imagePath`, `interpretation` và `followUp` với hai trường `focus` và `movingOn` theo chiều đã rút. Chủ đề hoặc kiểu trải sai nhận HTTP 400 với mã `INVALID_TOPIC` hoặc `INVALID_SPREAD`. JSON sai hoặc chứa trường ngoài hợp đồng nhận HTTP 400 với mã `INVALID_REQUEST`. Phản hồi thành công và lỗi dữ liệu đặt `Cache-Control: no-store`.

`POST /api/readings/clarifier` nhận `readingId` và `slots` gồm các vị trí đã chọn từ 1 đến 5, theo thứ tự cộng dồn. Spring Boot giữ năm lá từ phần còn lại của chính bộ bài đã xáo. Phản hồi `{ readingId, cards }` chỉ chứa các lá khách đã chọn. Gửi lại cùng lựa chọn sẽ nhận đúng các lá và chiều cũ. Chọn vượt hạn mức nhận HTTP 409 với mã `CLARIFIER_LIMIT`. Đổi một vị trí đã mở nhận HTTP 409 với mã `CLARIFIER_SELECTION`. Client cũ gửi riêng `readingId` vẫn nhận `{ readingId, card }` cho lá làm rõ đầu tiên. Mã lượt nằm trong bộ nhớ tiến trình và có hiệu lực tối đa hai giờ. Khi hết hạn hoặc sau khi Spring Boot khởi động lại, API trả HTTP 404 với mã `READING_EXPIRED`.

`POST /api/readings/follow-up` của Next.js nhận mã lượt, câu hỏi, bối cảnh hỏi đáp gần đây và trường `consent: true` khi khách gửi biểu mẫu. Next.js lấy các lá của lượt từ Spring Boot, rồi gọi Gemini bằng khóa máy chủ. API trả lời tiếng Việt gồm mở đầu, các đoạn giải thích tình huống trong `explanation` khi phù hợp, diễn giải từng lá, phần tổng hợp, các bước có thể thử và một câu tiếp nối khi cần. Nếu gọi Gemini thất bại, giao diện hiện lời gợi ý biên soạn.

```powershell
$body = @{ topic = 'GENERAL'; spread = 'WEEKLY' } | ConvertTo-Json -Compress
Invoke-RestMethod -Uri 'http://localhost:3000/api/readings' -Method Post -ContentType 'application/json' -Body $body
```

Bộ bài có **78 lá** gồm 22 lá Ẩn chính và 56 lá Ẩn phụ. Bốn bộ Gậy, Cốc, Kiếm và Tiền có 14 lá mỗi bộ. Spring Boot rút các lá khác nhau từ cả bộ theo kiểu trải. Mỗi lá có ảnh riêng, lời giải xuôi và ngược, cùng lời gợi mở theo vị trí. Tổng kết dùng các lá vừa rút. Tải lại hay kết thúc sẽ xóa phiên đang xem.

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

Từ `backend`, chạy `.\mvnw.cmd test`. Kiểm thử xác nhận đủ 78 mã lá với lời giải hai chiều, số lượng và thứ tự vị trí của từng kiểu trải, khả năng lấy lại lượt cho phần hỏi tiếp, lá làm rõ khác các lá đã rút và phản hồi lỗi có tiêu đề `no-store`.

### Frontend

Từ `frontend`, chạy `npm.cmd ci`, sau đó chạy `npm.cmd run typecheck`, `npm.cmd run lint` và `npm.cmd run build`.

### Trình duyệt

Mở Network trong Chromium và đi qua cả ba kiểu trải trên mobile và desktop. Bấm đúp nút rút tạo một POST với `topic` và `spread` nếu dùng kiểu khác Ba lá. Thử lật từ phải sang trái và chọn lại lá đã mở. Đối chiếu từng lá với phản hồi của Spring Boot, kiểm tra thứ tự lật và xác nhận vẫn chỉ có một POST rút bài. Thử nút lật lần lượt và **Lật tất cả**. Dùng nút Quay lại, Tiến tới và **Xem lại** từ `/tong-ket` để kiểm tra bàn giữ đúng các lá và thứ tự lật. Thử Enter hoặc Space và chế độ giảm chuyển động. Khi kết thúc rồi rút lại, kiểm tra lượt mới có `readingId` khác và câu hỏi trống.

Khi chạy thiếu khóa API, sau khi lật đủ ba lá, thử tâm sự “Mình vẫn nhớ người ấy quá”, rồi trả lời “mỗi ngày” và “vào buổi tối”. Hỏi “Tối nay mình nên làm gì khi lại muốn nhắn cho người ấy?” để kiểm tra tùy chọn **Rút 1 lá làm rõ**. Cũng có thể nhắn “Bốc thêm hai lá”, chọn hai vị trí rồi đối chiếu ảnh và tên lá với phản hồi. Network có một POST với mã lượt và vị trí khi đã chọn đủ. Sau đó thử yêu cầu hai lá nữa. Trang sẽ báo còn một lá và cho phép hỏi tiếp.

Khi có khóa API, kiểm tra Network lúc nhập câu hỏi và lúc bấm **Xem câu trả lời**. Trình duyệt chỉ gửi câu hỏi tới `/api/readings/follow-up` trên cùng origin khi gửi biểu mẫu. Kết quả hiện trong cùng tab. Đối chiếu hình, chiều và lời giải từng lá rồi bấm **Trò chuyện tiếp** để thử gửi câu hỏi thứ hai trong cùng lượt. Nếu xử lý lỗi hoặc hết thời gian chờ, trang dùng gợi ý có sẵn.

Dùng phản hồi mô phỏng có độ trễ để kiểm tra các lá lật lệch nhịp trong lúc chờ. Bật chế độ giảm chuyển động để kiểm tra các lá đứng yên. Ở cả hai chế độ, phần chờ nhường chỗ cho lời giải khi có phản hồi.

Dừng Spring Boot để kiểm tra trạng thái lỗi. Sau khi chạy lại backend, bấm **Thử lại** để tiếp tục với cùng chủ đề và kiểu trải.

## Nhạc nền

**Crickets** của SpringySpringo là bản piano ambient lấy cảm hứng từ Minecraft. Website phát trực tiếp tệp MP3 128 kb/s tại `frontend/public/audio/crickets.mp3`. [Trang phát hành](https://opengameart.org/content/crickets-general-calm-ambient-music) · [Giấy phép CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)

## Hình minh họa

Nền hồ băng xanh nước biển, rừng thông Noel và sprite người tuyết đều dùng tranh pixel 2D tạo riêng bằng ImageGen tích hợp. Ảnh nằm ở `frontend/public/art/noel-blue-ice-lake.webp`, `frontend/public/art/noel-pixel-forest.webp` và `frontend/public/art/noel-snowman-pixel.png`. Người tuyết đi theo vòng trên tuyết bằng CSS, cùng hiệu ứng tuyết pixel trên trang chủ. Khi bật giảm chuyển động, người tuyết đứng ở tiền cảnh và tuyết ngừng rơi.

Ba mặt lưng Tarot Noel là tranh pixel 2D tạo bằng ImageGen tích hợp. Trang chủ dùng hình cây thông phủ tuyết, trăng khuyết và bông tuyết. Bàn bài và hoạt ảnh chờ câu trả lời cùng dùng mặt lưng trăng khuyết. Ba tệp WebP nằm trong `frontend/public/art/`, tên `noel-tarot-fir.webp`, `noel-tarot-moon.webp` và `noel-tarot-snowflake.webp`.

Ảnh trang chủ, mặt lưng và 78 mặt bài được tạo bằng ImageGen tích hợp. Bản WebP lưu ở `frontend/public/art/deck.webp` và `frontend/public/cards/`. Các mặt bài dùng cùng phong cách tranh khắc đồng, với sắc đồng ấm cho Gậy, xanh thủy sắc cho Cốc, lam xám cho Kiếm và xanh ô liu cho Tiền. Trình duyệt chỉ tải mặt bài khi lật lá đó. Font Playfair Display và Be Vietnam Pro được đóng gói với frontend.

<details>
<summary>Prompt tạo hình</summary>

**Mặt lưng Tarot Noel**

> Use case: illustration-story
> Asset type: one 2D pixel-art sprite sheet of three matching winter Tarot card backs for a Vietnamese Christmas-themed Tarot website. They will be cut apart and animated as a small deck on a dark water-blue winter homepage and snowy pine scene.
> Composition: exactly three separate, tall, upright rectangular cards in a single horizontal row across a landscape canvas. Each occupies the middle of its own equal-width column. All three have the same aspect ratio of approximately 4:7, same size, same flat front-on alignment and generous transparent gutters. The top and bottom edges line up. Show each one fully, including all four corners. Each outer card silhouette is a crisp rectangle with slight pixel-step corners. Transparent space everywhere outside each card. No tilt, depth, paper mockup, reflections or cast shadows.
> Design: an elegant shared double border made of two very fine pixelated icy silver-blue lines, thin antique champagne-gold corner stars and tiny frost filigree. Midnight navy to indigo background with a small cool-blue glow behind each motif. A legible pattern of snow flecks and small diamond stars. The cards feel collectible, festive and restrained. Keep a strong bold center motif with breathing space and clear readability around 70–150 pixels width. Keep the same border, margin, colors and detail level on all three.
> Motifs from left to right: (1) a centered frost-covered fir in cool blue-green and a few warmly glowing gold lights, (2) a centered large warm champagne crescent moon cradled by two symmetric branches of winter pine with a single clean star above, (3) a large symmetrical six-point ice crystal in pale blue and silver with small restrained champagne details.
> Style and palette: crisp hand-pixeled retro 2D 16-bit art, square pixel clusters, delicate sparse dithering, no soft painted edges. Midnight navy, steel and lake blue, periwinkle snow, pale icy silver, muted antique champagne. Match a 2D snowy woodland Christmas scene. Original artwork with no recreations of commercial game art.
> Constraints: only the three independent card backs. No people, words, lettering, numerals, logos, labels, text, watermark, background scene or any decorative elements outside the cards.

**Nền hồ băng xanh nước biển**

> Use case: illustration-story
> Asset type: a 16:9 panoramic backdrop for the Christmas homepage of a Vietnamese Tarot site. The foreground UI includes a separate small 2D pixel-art panel of a violet-blue snowy pine grove, crescent moon, and a tiny snowman. Make this landscape look like the same illustrated world.
> Scene: calm winter evening on the shore of a frozen lake. The ice is water blue, with subdued cyan and periwinkle bands, sparse pixel cracks and a faint moonlit reflection. Layered snow-dusted pines at both shores, with a few warm points of light among the far trees. Breezy pale winter clouds over a low row of forested hills. Clear visual separation between the wide sheet of blue ice, the snowbanks and the pine silhouettes.
> Composition: full-bleed wide 16:9 landscape, horizon around the middle. The frozen lake should run across most of the lower part and clearly read even on a narrow center-right crop. Keep the upper-left and mid-left open and dim for a large cream Vietnamese heading. Put delicate foreground spruce silhouettes along the edges and detailed snowbanks toward lower corners. Neither the lake nor the sky should be blank; use sparse intricate pixels and let the quiet areas support typography.
> Style: original hand-pixeled flat 2D 16-bit illustration, like a detailed vintage pixel adventure background. Visible square pixel clusters and restrained dithering, naturally tapering branch silhouettes, layered flat planes, ornamental detail in the pines. Side-on panorama with gentle distance. No isometric construction, cubes, extruded terrain, block-shaped trees, or game textures.
> Palette: atmospheric deep water blue and indigo, dusty blue and periwinkle snow, muted steel cyan ice, a little old gold light. Restrained brightness with small light accents for an evening that is easy on the eyes.
> Constraints: scenery only. No characters, snowman, Tarot cards, frame, UI, lettering, logos, watermarks, or recreated elements from existing games. Snowfall will be animated separately by CSS.

**Rừng thông Noel pixel**

> Use case: illustration-story
> Asset type: square pixel-art Christmas woodland backdrop for an interactive Tarot hero.
> Scene: a small snowy evergreen grove at winter blue hour, viewed gently downward like a cozy 16-bit game scene. Multiple clearly shaped Christmas fir trees flank the LEFT and RIGHT edges and sit in the distance. A few taller forest-green firs with restrained champagne fairy lights, cranberry ornaments and blue-grey snowcaps. Tiny crescent moon near the top and a dark slate-green sky softening into a distant tree line. Snowy ground visible through the middle and lower two thirds.
> Composition: the middle must remain a wide, low-detail SNOW CLEARING, because three separate black-plum and gold Tarot cards will be layered into the middle. Keep that center open and an unobstructed, readable walking surface around it for a separate animated snowman, especially near the bottom and both sides. Suggest a subtle oval path through the snow with slightly darker short snow banks or footprints. Frame the scene with staggered firs, without any physical frame. The forest must be visible on all sides at small mobile sizes.
> Style and palette: true retro square-pixel game art, crisp stepped contours, deliberate 16-bit clusters and light dither, rendered in a fresh premium editorial composition. Muted eucalyptus greens, dusty teal, slate shadows, soft grey-blue snow and only small warm golden points. Gentle dusk, balanced values, avoid overwhelmingly dark black and bright white. Keep it visually warm and festive.
> Constraints: no snowman or other characters, no Tarot cards, no letters, no logo, no watermark, no interface. 1:1 full-bleed artwork.

**Sprite người tuyết pixel**

> Use case: illustration-story
> Asset type: single transparent 16-bit pixel-art mascot sprite for a Christmas Tarot homepage.
> Subject: a small adorable original snowman pet, in a clear three-quarter FRONT pose facing the right. It has two compact powder-blue and ivory snowballs, tiny feet visible under its body, charcoal button eyes, an orange carrot nose pointing RIGHT, a small deep blue-green top hat, a knitted cranberry red scarf with a short tail to the left, and warm dark-brown twig arms. An expression of curiosity, a compact rounded silhouette, strong readable eyes and scarf at 34–75px display size. Standing pose suited to a soft walking bob.
> Style: true crisp 16-bit pixel sprite, chunky orthogonal pixel clusters, stepped outlines and flat discrete colors, limited palette, softly lit grey-blue body with a dark indigo outline. A snowman sprite conceptually on a 32 x 40 pixel grid, upscaled with hard nearest-neighbor edges. No antialias or fuzzy soft rendering.
> Composition: exactly one full-body sprite, centered with a little transparent padding on all sides. Show its hat and feet in full. Fully transparent outside the sprite, no ground, cast shadow, backdrop, borders, type, extra particles or other sprites.

**Cảnh Noel màu nước**

> Use case: illustration-story
> Asset type: square backdrop for the right-hand illustration panel of a Vietnamese tarot site's Christmas homepage. It will have three separate dark burgundy-and-gold tarot cards composited over the center by code.
> Primary request: a bright, snowy Christmas forest scene with an unmistakable decorated fir tree and a warm, friendly snowman.
> Scene and arrangement: a large deep-green Christmas fir hugs the LEFT EDGE, with its tip near the top left. It has fine snow frosting, small red berries and warm amber lights. An expressive classic two-snowball snowman, carrot nose, charcoal-black little top hat or knitted cap, small deep red knitted scarf and stick arms, stands near the FAR RIGHT EDGE at the lower right, clearly recognizable and comfortably inside the frame. A few muted smaller frosted evergreens at the edges, soft distant trees, smooth snowy ground. A very pale winter sky with a subtle crescent moon high above center. Reserve the center (horizontal 26–75%, vertical 29–78%) as a luminous, nearly white, low-detail opening so the separate tarot cards can sit there. Keep the snowy tree and snowman fully readable in the strips outside that center, especially the rightmost snowman. Let the lower foreground be snowy and open.
> Style: a polished storybook landscape with realistic watercolor/gouache textures and finely drawn botanical details. Natural grain, delicate evergreen needles, dimensional hand-painted snow, soft winter daylight. Understated vintage Christmas editorial, for adults. Landscape within a SQUARE image, full bleed, no decorative border.
> Palette: dominant ivory snow and pale blue-grey shadows, deep pine green fir, restrained dark cranberry red and champagne glow.
> Constraints: scene only, no cards, no typography, no logos, no poster or frame, no giant graphics, no people, no gift boxes in the center. Keep the composition light and mostly white with defined edge subjects.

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
