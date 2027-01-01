import type { Metadata } from "next";
import { Vazirmatn } from "next/font/google";
import { ThemeProvider } from "@/components/ThemeProvider";
import "./globals.css";

const vazirmatn = Vazirmatn({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "700", "800"],
  variable: "--font-vazirmatn",
  display: "swap",
});

export const metadata: Metadata = {
  title: "دفتر مطالعه | پلتفرم درسی، آزمون و فلش‌کارت",
  description: "مطالعه ساختارمند جزوه‌های دانشگاهی، بانک سؤال ۸ نوعی، فلش‌کارت مرور فاصله‌دار و مسابقه علمی",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl" suppressHydrationWarning className={vazirmatn.variable}>
      <body className="min-h-screen font-sans antialiased bg-paper text-ink">
        <ThemeProvider>
          <a href="#main-content" className="skip-link">
            پرش به محتوای اصلی
          </a>
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
