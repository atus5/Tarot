import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import "@fontsource/be-vietnam-pro/400.css";
import "@fontsource/be-vietnam-pro/500.css";
import "@fontsource/be-vietnam-pro/600.css";
import "@fontsource/playfair-display/500.css";
import "@fontsource/playfair-display/500-italic.css";
import "./globals.css";
import "./christmas.css";
import { ChristmasSnowfall } from "./christmas-snowfall";
import { ThemeMusic } from "./theme-music";

export const metadata: Metadata = {
  title: {
    default: "Lá & Trăng · Trải bài Tarot",
    template: "%s · Lá & Trăng",
  },
  description: "Chọn trải Một lá, Ba lá hoặc Nhịp tuần để dành một khoảng lặng và tự chiêm nghiệm.",
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  await connection();

  return (
    <html lang="vi">
      <body className="christmas-theme flex min-h-dvh flex-col">
        <ChristmasSnowfall />
        <a className="skip-link" href="#noi-dung">Đến nội dung chính</a>
        <header className="site-header">
          <div className="site-header-inner flex items-center justify-between">
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- Leaving through the logo clears the in-memory reading. */}
            <a href="/" className="wordmark">
              <span className="brand-mark" aria-hidden="true"><span>✦</span></span>
              Lá &amp; Trăng
            </a>
            <ThemeMusic src="/audio/crickets.mp3" />
          </div>
        </header>
        {children}
        <footer className="site-footer">
          <Link href="/quyen-rien-tu">Quyền riêng tư</Link>
        </footer>
      </body>
    </html>
  );
}
