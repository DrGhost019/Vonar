"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogIn, UserPlus, Sparkles } from "lucide-react";

interface Props {
  title?: string;
  subtitle?: string;
  onVerified?: (user: { userId: string; displayName: string }) => void;
}

export function OtpAuthCard({
  title = "ورود به حساب کاربری وُنار",
  subtitle = "برای ارسال عکس یلدایی، شرکت در مسابقات و بازی با دوستان، وارد حساب کاربریت شو یا در چند ثانیه ثبت‌نام کن.",
}: Props) {
  const pathname = usePathname() || "/";
  const nextQuery = encodeURIComponent(pathname);

  return (
    <div className="card-vonar p-6 sm:p-7 max-w-md mx-auto text-center space-y-5">
      <div className="mx-auto w-12 h-12 rounded-2xl bg-[#641E2B]/10 border border-[#D5AD68]/45 flex items-center justify-center text-[#A83246]">
        <Sparkles className="w-6 h-6" />
      </div>

      <div className="space-y-2">
        <h3 className="text-lg font-extrabold text-vonar-crimson">{title}</h3>
        <p className="text-sm text-vonar-muted leading-7">{subtitle}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
        <Link
          href={`/auth?mode=login&next=${nextQuery}`}
          className="inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-gradient-to-l from-[#7C2233] to-[#5E1624] hover:from-[#8D283B] hover:to-[#6E1A2A] text-[#FFF8EC] font-bold text-sm shadow-md transition-all"
        >
          <LogIn className="w-4 h-4" />
          <span>ورود</span>
        </Link>

        <Link
          href={`/auth?mode=register&next=${nextQuery}`}
          className="inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl border border-[#D5AD68]/55 font-bold text-sm transition-colors hover:bg-[#D5AD68]/15"
        >
          <UserPlus className="w-4 h-4" />
          <span>ثبت‌نام</span>
        </Link>
      </div>
    </div>
  );
}
