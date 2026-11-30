import type { Metadata } from "next";
import { Merriweather, Playfair_Display } from "next/font/google";
import "./globals.css";

// Sử dụng Merriweather: font báo chí truyền thống chuẩn mực cho toàn bộ nội dung website
const merriweather = Merriweather({
  weight: ["300", "400", "700", "900"],
  subsets: ["vietnamese", "latin"],
  variable: "--font-merriweather",
  display: "swap",
});

// Playfair Display: font nghệ thuật cao cấp chỉ dành riêng cho tiêu đề Tạp chí trên Header
const playfair = Playfair_Display({
  weight: ["600", "700", "800", "900"],
  subsets: ["vietnamese", "latin"],
  variable: "--font-playfair",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Tạp chí Việt Nam Travel",
    template: "%s | Việt Nam Travel",
  },
  description: "Tạp chí điện tử chuyên sâu về du lịch, văn hóa và di sản Việt Nam.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="vi"
      className={`${merriweather.variable} ${playfair.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-serif bg-[#fbfbf9] text-slate-900">
        {children}
      </body>
    </html>
  );
}
