import type { Metadata } from "next";
import "./globals.css";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { PersianDigitsEnforcer } from "@/components/PersianDigitsEnforcer";

export const metadata: Metadata = {
  title: "وُنار | یه شب بلند، کلی خاطره قشنگ!",
  description:
    "جشن آنلاین شب یلدا توسط vo. — فال حافظ، مسابقه عکس یلدایی، مسابقه چیستان، بازی آنلاین اسم و فامیل، اشعار و کارت تبریک شب چله.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fa" dir="rtl" suppressHydrationWarning>
      <head>
        <link rel="icon" type="image/png" href="/vonar-logo.png?v=3" />
        <link rel="shortcut icon" type="image/png" href="/vonar-logo.png?v=3" />
        <link rel="apple-touch-icon" href="/vonar-logo.png?v=3" />
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('vonar-theme');if(t==='dark'){document.documentElement.classList.add('dark');}}catch(e){}})();`,
          }}
        />
      </head>
      <body className="font-sans min-h-screen flex flex-col bg-vonar-cream text-vonar-ink antialiased transition-colors duration-300">
        <PersianDigitsEnforcer />
        <Navbar />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}