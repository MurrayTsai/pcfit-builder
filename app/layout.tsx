import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PCFit装机助手 - 不懂电脑也能选对配置",
  description:
    "告诉预算和用途，自动为你生成一台兼容、够用、不浪费钱的电脑配置。",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="min-h-screen antialiased text-slate-100">
        {children}
      </body>
    </html>
  );
}
