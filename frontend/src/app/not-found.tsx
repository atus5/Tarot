import Link from "next/link";

export default function NotFound() {
  return (
    <main id="noi-dung" className="reading-shell flex flex-1 items-center"
      aria-labelledby="not-found-title" tabIndex={-1}>
      <section className="reading-surface reading-result w-full text-center">
        <p className="eyebrow">404</p>
        <h1 className="display-title reading-title" id="not-found-title">Không tìm thấy trang</h1>
        <Link className="button button-outline" href="/">Về trang chủ</Link>
      </section>
    </main>
  );
}
