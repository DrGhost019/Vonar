"use client";

import { useState } from "react";
import { Phone, KeyRound, User, CheckCircle2 } from "lucide-react";

interface Props {
  title?: string;
  subtitle?: string;
  onVerified: (user: { userId: string; displayName: string }) => void;
}

export function OtpAuthCard({
  title = "ورود سریع با شماره موبایل",
  subtitle = "برای شرکت در مسابقات و ثبت امتیاز، نام و شماره تلفنت رو وارد کن. شماره‌ات هیچ‌جا نمایش داده نمی‌شه.",
  onVerified,
}: Props) {
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [displayName, setDisplayName] = useState("");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [devCode, setDevCode] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleRequestOtp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/request-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ displayName, phone }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "خطا در ارسال کد تأیید");
      if (data.devCode) setDevCode(data.devCode);
      setStep("otp");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "خطای غیرمنتظره رخ داد");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ displayName, phone, code }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "کد تأیید نادرست است");
      onVerified(data.user);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "خطای غیرمنتظره رخ داد");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="card-vonar p-6 max-w-md mx-auto">
      <h3 className="text-lg font-bold text-vonar-crimson">{title}</h3>
      <p className="mt-1 text-sm text-vonar-muted leading-6">{subtitle}</p>

      {error && (
        <div className="mt-4 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {step === "phone" ? (
        <form onSubmit={handleRequestOtp} className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-vonar-ink mb-1.5">
              نام نمایشی شما
            </label>
            <div className="relative">
              <User className="h-4 w-4 text-vonar-muted absolute right-3.5 top-3" />
              <input
                type="text"
                required
                minLength={2}
                maxLength={40}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="مثلاً: سارا محمدی"
                className="input-vonar pr-10"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-vonar-ink mb-1.5">
              شماره موبایل
            </label>
            <div className="relative">
              <Phone className="h-4 w-4 text-vonar-muted absolute right-3.5 top-3" />
              <input
                type="tel"
                dir="ltr"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="09123456789"
                className="input-vonar pr-10 text-left"
              />
            </div>
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? "در حال ارسال کد..." : "دریافت کد تأیید یک‌بارمصرف"}
          </button>
        </form>
      ) : (
        <form onSubmit={handleVerifyOtp} className="mt-5 space-y-4">
          {devCode && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs text-amber-900">
              <strong>حالت توسعه (Dev):</strong> کد تأیید آزمایشی شما:{" "}
              <span className="font-mono text-sm font-bold tracking-widest">{devCode}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-vonar-ink mb-1.5">
              کد ۵ رقمی ارسال‌شده به {phone}
            </label>
            <div className="relative">
              <KeyRound className="h-4 w-4 text-vonar-muted absolute right-3.5 top-3" />
              <input
                type="text"
                dir="ltr"
                inputMode="numeric"
                required
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="12345"
                className="input-vonar pr-10 text-center tracking-[0.4em] font-bold text-base"
              />
            </div>
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full">
            <CheckCircle2 className="h-4 w-4" />
            {loading ? "در حال بررسی..." : "تأیید و ورود به مسابقه"}
          </button>

          <button
            type="button"
            onClick={() => {
              setStep("phone");
              setCode("");
              setError(null);
            }}
            className="w-full text-center text-xs text-vonar-muted hover:text-vonar-crimson"
          >
            ویرایش شماره تلفن یا ارسال مجدد
          </button>
        </form>
      )}
    </div>
  );
}
