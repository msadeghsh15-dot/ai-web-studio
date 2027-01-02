import type { Metadata, Viewport } from "next";
import { Vazirmatn } from "next/font/google";
import { ThemeProvider } from "@/components/ThemeProvider";
import "./globals.css";

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") ||
  "https://darsyar-study.netlify.app";

const vazirmatn = Vazirmatn({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "700", "800"],
  variable: "--font-vazirmatn",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#0F3D31" },
    { media: "(prefers-color-scheme: dark)", color: "#0D1F1B" },
  ],
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "دفتر مطالعه | دانشگاه علوم پزشکی قم",
    template: "%s | دفتر مطالعه علوم پزشکی قم",
  },
  description:
    "پلتفرم اختصاصی مطالعه هوشمند دانشجویان دانشگاه علوم پزشکی قم؛ جزوات PDF محافظت‌شده، فلش‌کارت مرور فاصله‌دار SM-2، جمع‌بندی شب امتحان و فضای اساتید.",
  keywords: [
    "دفتر مطالعه",
    "دانشگاه علوم پزشکی قم",
    "جزوه علوم پزشکی",
    "فلش کارت SM-2",
    "مهندسی بهداشت حرفه‌ای و ایمنی",
    "جمع بندی شب امتحان",
    "بانک سوالات دانشگاهی",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "fa_IR",
    url: SITE_URL,
    siteName: "دفتر مطالعه | دانشگاه علوم پزشکی قم",
    title: "دفتر مطالعه | پلتفرم هوشمند دانشگاه علوم پزشکی قم",
    description:
      "جزوات محافظت‌شده، مرور و یادگیری فعال، جمع‌بندی شب امتحان و داشبورد اختصاصی اساتید دانشگاه علوم پزشکی قم.",
    images: [
      {
        url: "/media/qums-banner.webp",
        width: 1280,
        height: 720,
        alt: "دفتر مطالعه — دانشگاه علوم پزشکی قم",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "دفتر مطالعه | دانشگاه علوم پزشکی قم",
    description:
      "جزوات PDF محافظت‌شده، فلش‌کارت SM-2 و جمع‌بندی شب امتحان ویژه دانشجویان دانشگاه علوم پزشکی قم.",
    images: ["/media/qums-banner.webp"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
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
