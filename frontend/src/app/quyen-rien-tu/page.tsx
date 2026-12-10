import type { Metadata } from "next";

export const metadata: Metadata = { title: "Quyền riêng tư" };

export default function PrivacyPage() {
  return (
    <main id="noi-dung" className="reading-shell follow-up-result-page" aria-labelledby="privacy-title" tabIndex={-1}>
      <article className="reading-surface follow-up-result-surface">
        <h1 className="display-title" id="privacy-title">Quyền riêng tư</h1>
        <div className="follow-up-result-body">
          <p>Câu hỏi ban đầu được xử lý trong trình duyệt. Khi rút bài, hệ thống chỉ nhận chủ đề và kiểu trải bạn đã chọn.</p>
          <p>
            Khi bạn gửi câu hỏi tiếp theo, Lá &amp; Trăng có thể chuyển câu hỏi, chủ đề, kiểu trải, thông tin về các lá đã lật và tối đa ba lượt
            hỏi đáp gần nhất tới hệ thống của bên thứ ba để soạn gợi ý. Bạn có thể lược bỏ tên thật và thông tin nhận dạng trước khi gửi.
          </p>
          <p>
            Bản lịch sử trong trình duyệt được giữ trong bộ nhớ của lượt trải và được xóa khi bạn kết thúc lượt hoặc rời trang.
            Ứng dụng không ghi câu hỏi và lời đáp vào URL, cookie hay bộ nhớ lưu trữ của trình duyệt.
          </p>
        </div>
      </article>
    </main>
  );
}
