"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function Footer() {
  const pathname = usePathname();
  if (pathname?.startsWith("/admin")) return null;

  return (
    <footer className="mt-16 w-full border-t border-[#E5D5C1] bg-vonar-crimson text-vonar-cream">
      <div className="w-full px-4 py-12 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12 items-start">
          {/* ستون معرفی برند */}
          <div className="md:col-span-4">
            <div className="flex items-center gap-3">
              <div className="h-12 w-16 rounded-xl bg-white p-1.5 flex items-center justify-center shrink-0">
                <img
                  src="/vonar-logo.png"
                  alt="وُنار"
                  className="h-12 w-auto object-contain shrink-0"
                />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">وُنار</h3>
                <p className="text-xs text-vonar-gold">
                  یه شب بلند، کلی خاطره قشنگ!
                </p>
              </div>
            </div>
            <p className="mt-4 text-sm leading-7 text-vonar-cream/85 max-w-md">
              جشن آنلاین شب یلدا به میزبانی{" "}
              <strong className="text-white">vo. (وُ)</strong>؛ فضایی صمیمی برای
              فال حافظ، مسابقه عکس، یلداتون و دورهمی بازی اسم و فامیل.
            </p>
          </div>

          {/* ستون دسترسی سریع */}
          <div className="md:col-span-4">
            <h4 className="text-sm font-bold text-vonar-gold">دسترسی سریع</h4>
            <ul className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2.5 text-sm text-vonar-cream/85">
              <li>
                <Link href="/hafez" className="hover:text-white transition">
                  فال حافظ
                </Link>
              </li>
              <li>
                <Link
                  href="/photo-contest"
                  className="hover:text-white transition"
                >
                  عکس یلدایی
                </Link>
              </li>
              <li>
                <Link href="/yaldaton" className="hover:text-white transition">
                  یلداتون
                </Link>
              </li>
              <li>
                <Link href="/game" className="hover:text-white transition">
                  اسم و فامیل
                </Link>
              </li>
              <li>
                <Link href="/poetry" className="hover:text-white transition">
                  اشعار یلدا
                </Link>
              </li>
              <li>
                <Link href="/facts" className="hover:text-white transition">
                  دانستنی‌های یلدا
                </Link>
              </li>
              <li>
                <Link href="/cards" className="hover:text-white transition">
                  کارت تبریک
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-white transition">
                  درباره وُنار
                </Link>
              </li>
            </ul>
          </div>

          {/* ستون پیام تبریک */}
          <div className="md:col-span-4 rounded-2xl bg-white/10 p-6 border border-white/15">
            <h4 className="text-sm font-bold text-vonar-gold">
              پیام تبریک vo.
            </h4>
            <p className="mt-2.5 text-sm leading-7 text-vonar-cream/90">
              بلندترین شب سال بهانه قشنگیه تا کمی از شلوغی روزمره فاصله بگیریم،
              کنار هم بخندیم و خاطره‌های تازه بسازیم. یلداتون مبارک!
            </p>
            <p className="mt-3 text-xs text-vonar-gold/90">
              Official Yalda Event Website • vo. 2026
            </p>
          </div>
        </div>

        <div className="mt-10 border-t border-white/15 pt-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-vonar-cream/70">
          <p>© ۱۴۰۵ وُنار — طراحی و اجرا توسط <span dir="ltr" className="inline-block font-bold">vo.</span> تمامی حقوق محفوظ است.</p>
          <div className="flex items-center gap-3">
            <Link href="/privacy" className="hover:underline">حریم خصوصی</Link>
            <span aria-hidden="true">•</span>
            <Link href="/terms" className="hover:underline">قوانین مسابقات</Link>
          </div>
          <p>
            شب یلدا بهانه است؛ مهم همین با هم بودن‌ها، خنده‌های از ته‌دل و
            خاطره‌هایی است که تا سال‌ها گرم‌مان می‌کند.
          </p>
        </div>
      </div>
    </footer>
  );
}
