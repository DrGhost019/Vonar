"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X, ShieldCheck, Sun, Moon } from "lucide-react";

const navItems = [
  { href: "/", label: "صفحه اصلی" },
  { href: "/hafez", label: "فال حافظ" },
  { href: "/photo-contest", label: "مسابقه عکس" },
  { href: "/riddles", label: "مسابقه چیستان" },
  { href: "/game", label: "اسم و فامیل" },
  { href: "/poetry", label: "اشعار یلدا" },
  { href: "/facts", label: "دانستنی‌ها" },
  { href: "/cards", label: "کارت تبریک" },
  { href: "/about", label: "درباره وُنار" },
];

export function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    setIsDark(document.documentElement.classList.contains("dark"));
  }, []);

  function applyTheme(next: boolean) {
    setIsDark(next);
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("vonar-theme", next ? "dark" : "light");
    } catch {
      // ignore
    }
  }

  function toggleTheme(e: React.MouseEvent<HTMLButtonElement>) {
    const next = !isDark;
    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => { ready: Promise<void> };
    };

    if (!doc.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      applyTheme(next);
      return;
    }

    const rect = e.currentTarget.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const maxRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    const transition = doc.startViewTransition(() => {
      applyTheme(next);
    });

    transition.ready.then(() => {
      document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${maxRadius}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: 550,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          pseudoElement: "::view-transition-new(root)",
        }
      );
    });
  }

  if (pathname?.startsWith("/admin")) return null;

  return (
    <header className="vonar-header sticky top-0 z-40 w-full border-b backdrop-blur-md transition-colors duration-300">
      <div className="flex w-full items-center justify-between gap-4 px-4 py-3 sm:px-8 lg:px-12">
        {/* لوگو در منتهاالیه راست */}
        <Link href="/" className="flex shrink-0 items-center gap-3">
          <img
            src="/vonar-logo.png"
            alt="لوگوی وُنار"
            className="vonar-logo-img h-14 w-auto object-contain"
          />
          <span className="text-xl font-extrabold tracking-tight text-vonar-crimson">
            وُنار
          </span>
        </Link>

        {/* لینک صفحات در وسط */}
        <nav className="hidden lg:flex flex-1 items-center justify-center gap-1 xl:gap-2">
          {navItems.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-xl px-3.5 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                  active ? "vonar-nav-active" : "vonar-nav-link"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* دکمه دارک‌مود (سمت راست) + پنل مدیریت (منتهاالیه چپ) */}
        <div className="hidden lg:flex shrink-0 items-center gap-2.5">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? "تغییر به حالت روشن" : "تغییر به حالت تاریک"}
            title={isDark ? "حالت روشن" : "حالت تاریک"}
            className="btn-secondary relative h-9 w-9 p-0 overflow-hidden"
          >
            <Sun
              className={`h-4 w-4 absolute transition-all duration-300 ${
                isDark ? "rotate-0 scale-100 opacity-100" : "-rotate-90 scale-0 opacity-0"
              }`}
            />
            <Moon
              className={`h-4 w-4 absolute transition-all duration-300 ${
                isDark ? "rotate-90 scale-0 opacity-0" : "rotate-0 scale-100 opacity-100"
              }`}
            />
          </button>

          <Link
            href="/admin"
            className="btn-secondary px-4 py-2 text-xs font-semibold"
          >
            <ShieldCheck className="h-4 w-4" />
            پنل مدیریت
          </Link>
        </div>

        {/* دکمه‌های موبایل */}
        <div className="flex lg:hidden items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? "حالت روشن" : "حالت تاریک"}
            className="btn-secondary h-9 w-9 p-0"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="btn-secondary p-2"
            aria-label="باز کردن منو"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="vonar-header lg:hidden border-t px-4 pb-4 pt-2">
          <div className="grid grid-cols-2 gap-2">
            {navItems.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={`rounded-xl px-3 py-2.5 text-sm font-medium text-center transition ${
                    active ? "vonar-nav-active" : "vonar-nav-link bg-vonar-cream/60"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <Link
              href="/admin"
              onClick={() => setOpen(false)}
              className="btn-secondary col-span-2 py-2 text-xs"
            >
              ورود به پنل مدیریت
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}