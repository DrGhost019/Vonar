"use client";

import type { CSSProperties } from "react";
import Link from "next/link";
import { Sparkles, Users, Trophy, Camera, HelpCircle, ArrowLeft } from "lucide-react";

interface YaldaHeroProps {
  photoCount: number;
  riddlePlayers: number;
}

const FALLING_ITEMS = [
  { src: "/ani1.png", left: "2%", size: 112, duration: 10.5, delay: 0, sway: 24, opacity: 0.7, blur: false },
  { src: "/ani2.png", left: "13%", size: 88, duration: 12.5, delay: -3.2, sway: -20, opacity: 0.55, blur: true },
  { src: "/ani1.png", left: "24%", size: 128, duration: 11.0, delay: -6.1, sway: 28, opacity: 0.72, blur: false },
  { src: "/ani2.png", left: "36%", size: 100, duration: 13.2, delay: -1.8, sway: -24, opacity: 0.6, blur: false },
  { src: "/ani1.png", left: "48%", size: 80, duration: 14.0, delay: -8.4, sway: 18, opacity: 0.45, blur: true },
  { src: "/ani2.png", left: "58%", size: 120, duration: 10.2, delay: -4.5, sway: -26, opacity: 0.7, blur: false },
  { src: "/ani1.png", left: "70%", size: 96, duration: 11.8, delay: -2.1, sway: 22, opacity: 0.6, blur: false },
  { src: "/ani2.png", left: "81%", size: 130, duration: 10.8, delay: -7.3, sway: -28, opacity: 0.72, blur: false },
  { src: "/ani1.png", left: "91%", size: 104, duration: 12.2, delay: -5.0, sway: -20, opacity: 0.65, blur: false },
];

export function YaldaHero({ photoCount, riddlePlayers }: YaldaHeroProps) {
  return (
    <section className="vonar-hero-bg relative w-full overflow-hidden text-white transition-colors duration-500">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 -right-24 h-96 w-96 rounded-full bg-vonar-pomegranate/40 blur-3xl animate-orb"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 left-10 h-[28rem] w-[28rem] rounded-full bg-vonar-gold/20 blur-3xl animate-orb"
        style={{ animationDelay: "2.2s" }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            "radial-gradient(rgba(213, 173, 104, 0.35) 1px, transparent 1px)",
          backgroundSize: "32px 32px",
        }}
      />

      {/* انیمیشن سقوط هندوانه و انار */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden z-0">
        {FALLING_ITEMS.map((item, idx) => (
          <img
            key={idx}
            src={item.src}
            alt=""
            className={`animate-yalda-fall absolute -top-36 select-none object-contain drop-shadow-lg ${
              item.blur ? "blur-[1px]" : ""
            }`}
            style={
              {
                left: item.left,
                width: `${item.size}px`,
                height: `${item.size}px`,
                animationDuration: `${item.duration}s`,
                animationDelay: `${item.delay}s`,
                "--sway-x": `${item.sway}px`,
                "--item-opacity": item.opacity,
              } as CSSProperties
            }
          />
        ))}
      </div>

      <div className="relative z-10 w-full px-4 py-14 sm:px-8 lg:px-12 lg:py-20">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <h1 className="animate-fade-up text-4xl sm:text-5xl xl:text-6xl font-extrabold leading-[1.2] tracking-tight">
              به{" "}
              <span className="bg-gradient-to-l from-[#F6DFB0] via-vonar-gold to-[#F8E7C2] bg-clip-text text-transparent">
                وُنار
              </span>{" "}
              خوش اومدی!
            </h1>

            <p className="animate-fade-up-delay-1 text-base sm:text-lg xl:text-xl leading-9 text-vonar-cream/90 max-w-3xl">
              بلندترین شب سال بهونه خوبیه برای کنار هم بودن، خندیدن، خاطره ساختن و کمی
              خوش‌گذرونی. امسال قراره یلدامون رو با هم متفاوت‌تر کنیم.
            </p>

            <div className="animate-fade-up-delay-2 flex flex-wrap items-center gap-4 pt-2">
              <Link
                href="/hafez"
                className="btn-gold-shimmer inline-flex items-center gap-2.5 rounded-2xl bg-gradient-to-l from-vonar-gold to-[#E5C17F] px-7 py-4 text-sm sm:text-base font-extrabold text-vonar-crimson-dark shadow-lg shadow-black/20 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl"
              >
                <Sparkles className="h-5 w-5" />
                فال حافظت رو بگیر
              </Link>

              <Link
                href="/game"
                className="group inline-flex items-center gap-2.5 rounded-2xl border border-white/25 bg-white/10 px-7 py-4 text-sm sm:text-base font-semibold text-white backdrop-blur-md transition-all duration-300 hover:-translate-y-0.5 hover:bg-white/20 hover:border-vonar-gold/50"
              >
                <Users className="h-5 w-5 text-vonar-gold" />
                یه دست اسم و فامیل بازی کن
                <ArrowLeft className="h-4 w-4 transition-transform duration-300 group-hover:-translate-x-1" />
              </Link>
            </div>

            <div className="animate-fade-up-delay-2 flex flex-wrap items-center gap-3 pt-4 text-xs sm:text-sm text-vonar-cream/80">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 backdrop-blur-sm">
                <Camera className="h-4 w-4 text-vonar-gold" />
                {photoCount} عکس در گالری
              </span>
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 backdrop-blur-sm">
                <HelpCircle className="h-4 w-4 text-vonar-gold" />
                {riddlePlayers} شرکت‌کننده یلداتون
              </span>
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 backdrop-blur-sm">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                اتاق‌های بازی آنلاین فعال
              </span>
            </div>
          </div>

          <div className="lg:col-span-5 relative">
            <div
              aria-hidden="true"
              className="absolute -inset-2 rounded-[2.25rem] bg-gradient-to-tr from-vonar-gold/35 via-vonar-pomegranate/20 to-vonar-gold/30 blur-xl opacity-70"
            />

            <div className="relative rounded-[2rem] border border-vonar-gold/30 bg-white/10 p-3 backdrop-blur-md shadow-2xl transition-transform duration-500 hover:-translate-y-1">
              <div className="vonar-hero-card rounded-[1.5rem] p-7 sm:p-9 text-center transition-colors duration-300">
                <div className="animate-float-slow inline-block">
                  <img
                    src="/vonar-logo.png"
                    alt="لوگوی وُنار"
                    className="vonar-logo-img mx-auto h-32 sm:h-40 w-auto object-contain drop-shadow-sm"
                  />
                </div>

                <div className="mt-4 space-y-1">
                  <p className="text-2xl font-extrabold tracking-tight text-vonar-crimson">
                    وُنار
                  </p>
                  <p className="text-sm font-medium text-vonar-muted">
                    یه شب بلند، کلی خاطره قشنگ!
                  </p>
                </div>

                <div className="mt-7 grid grid-cols-2 gap-3.5 text-right">
                  <Link
                    href="/photo-contest"
                    className="vonar-hero-mini group rounded-2xl p-4 transition-all duration-300 hover:shadow-md"
                  >
                    <div className="flex items-center justify-between">
                      <Trophy className="h-5 w-5 text-vonar-gold transition-transform duration-300 group-hover:scale-110" />
                      <ArrowLeft className="h-3.5 w-3.5 text-vonar-muted transition-transform duration-300 group-hover:-translate-x-1" />
                    </div>
                    <span className="mt-2.5 block font-extrabold text-vonar-crimson text-sm sm:text-base">
                      ۲ جایزه اصلی
                    </span>
                    <span className="text-xs text-vonar-muted">عکس + چیستان</span>
                  </Link>

                  <Link
                    href="/game"
                    className="vonar-hero-mini group rounded-2xl p-4 transition-all duration-300 hover:shadow-md"
                  >
                    <div className="flex items-center justify-between">
                      <Users className="h-5 w-5 text-vonar-green transition-transform duration-300 group-hover:scale-110" />
                      <ArrowLeft className="h-3.5 w-3.5 text-vonar-muted transition-transform duration-300 group-hover:-translate-x-1" />
                    </div>
                    <span className="mt-2.5 block font-extrabold text-vonar-green text-sm sm:text-base">
                      ۲ تا ۱۰ نفر
                    </span>
                    <span className="text-xs text-vonar-muted">اتاق خصوصی بازی</span>
                  </Link>
                </div>
              </div>

              {/* برچسب شعله‌ور */}
              <div className="hidden sm:flex animate-float-reverse items-center gap-2 absolute -top-4 left-6 rounded-full border border-orange-400/50 bg-[#3A0E17]/95 px-3.5 py-1.5 text-[11px] font-bold text-vonar-gold shadow-lg backdrop-blur-md">
                <span className="relative flex h-5 w-5 items-center justify-center">
                  <span className="absolute inset-0 rounded-full bg-orange-500/35 blur-sm animate-pulse" />
                  <svg viewBox="0 0 24 24" className="relative h-5 w-5 overflow-visible" aria-hidden="true">
                    <circle cx="9" cy="6" r="1" fill="#FDE047" className="flame-ember-1" />
                    <circle cx="15" cy="7" r="0.85" fill="#FB923C" className="flame-ember-2" />
                    <path
                      className="flame-outer"
                      fill="#EA580C"
                      d="M12 2.2C12 2.2 17.8 7.5 17.8 13.4C17.8 17.4 15.2 20.8 12 20.8C8.8 20.8 6.2 17.4 6.2 13.4C6.2 10.6 7.8 8.3 9.2 6.8C9.1 8.5 9.8 9.6 10.4 10.2C10.2 7.2 12 2.2 12 2.2Z"
                    />
                    <path
                      className="flame-mid"
                      fill="#F59E0B"
                      d="M12.2 6.8C12.2 6.8 16 10.5 16 14.3C16 17.3 14.3 20 12 20C9.7 20 8 17.3 8 14.3C8 12.1 9.5 10.1 10.4 9.2C10.5 10.6 11.1 11.4 11.6 11.8C11.5 9.8 12.2 6.8 12.2 6.8Z"
                    />
                    <path
                      className="flame-core"
                      fill="#FEF08A"
                      d="M12 12.2C12 12.2 14.2 14.5 14.2 16.7C14.2 18.5 13.2 19.8 12 19.8C10.8 19.8 9.8 18.5 9.8 16.7C9.8 14.5 12 12.2 12 12.2Z"
                    />
                  </svg>
                </span>
                جشن آنلاین شب چله
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}