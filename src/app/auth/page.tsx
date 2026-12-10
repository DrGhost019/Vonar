"use client";

import { validatePasswordStrength } from "@/lib/password";

import { Suspense, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  User,
  Lock,
  Mail,
  Calendar,
  LogIn,
  UserPlus,
  Eye,
  EyeOff,
  AtSign,
  Sparkles,
} from "lucide-react";

const SHAMSI_MONTHS = [
  { value: "01", label: "فروردین" },
  { value: "02", label: "اردیبهشت" },
  { value: "03", label: "خرداد" },
  { value: "04", label: "تیر" },
  { value: "05", label: "مرداد" },
  { value: "06", label: "شهریور" },
  { value: "07", label: "مهر" },
  { value: "08", label: "آبان" },
  { value: "09", label: "آذر" },
  { value: "10", label: "دی" },
  { value: "11", label: "بهمن" },
  { value: "12", label: "اسفند" },
];

function toPersianDigits(input: string | number): string {
  const map = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];
  return String(input).replace(/\d/g, (d) => map[Number(d)]);
}

function WholePomegranateIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M9.2 5.4L8.6 2.8L10.7 4L12 2.2L13.3 4L15.4 2.8L14.8 5.4"
        fill="currentColor"
        opacity="0.92"
      />
      <path
        d="M12 5C7.6 5 4.3 8.3 4.3 12.8C4.3 17.6 7.9 21.2 12 21.2C16.1 21.2 19.7 17.6 19.7 12.8C19.7 8.3 16.4 5 12 5Z"
        fill="currentColor"
      />
      <path
        d="M8.5 9.2C7.4 10.4 7 12.1 7.2 13.7"
        stroke="white"
        strokeOpacity="0.38"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
      />
    </svg>
  );
}

function AuthPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialMode = searchParams.get("mode") === "register" ? "register" : "login";
  const nextPath = searchParams.get("next") || "/";
  const oauthError = searchParams.get("error");

  const [mode, setMode] = useState<"login" | "register">(initialMode);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(() => {
    if (oauthError === "google_not_configured") {
      return "ورود با گوگل هنوز در تنظیمات سرور (.env) فعال نشده است (GOOGLE_CLIENT_ID و GOOGLE_CLIENT_SECRET را تنظیم کنید).";
    }
    if (oauthError) return "خطا در ورود با حساب گوگل. لطفاً دوباره تلاش کنید.";
    return null;
  });

  // فرم ورود
  const [loginUsername, setLoginUsername] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showLoginPass, setShowLoginPass] = useState(false);

  // فرم ثبت‌نام
  const [fullName, setFullName] = useState("");
  const [regUsername, setRegUsername] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showRegPass, setShowRegPass] = useState(false);
  const [birthYear, setBirthYear] = useState("1380");
  const [birthMonth, setBirthMonth] = useState("09");
  const [birthDay, setBirthDay] = useState("30");
  const [email, setEmail] = useState("");

  const years = useMemo(() => {
    const arr: string[] = [];
    for (let y = 1404; y >= 1320; y--) arr.push(String(y));
    return arr;
  }, []);

  const days = useMemo(() => {
    const maxDay = Number(birthMonth) <= 6 ? 31 : 30;
    const arr: string[] = [];
    for (let d = 1; d <= maxDay; d++) arr.push(String(d).padStart(2, "0"));
    return arr;
  }, [birthMonth]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: loginUsername,
          password: loginPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "خطا در ورود");

      if (data.isAdmin) {
        window.location.href = "/admin";
      } else {
        window.location.href = nextPath.startsWith("/") ? nextPath : "/";
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "خطا در ارتباط با سرور");
    } finally {
      setLoading(false);
    }
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (regPassword !== confirmPassword) {
      setError("رمز عبور و تکرار آن یکسان نیستند.");
      return;
    }

    setLoading(true);
    try {
      const birthDateShamsi = `${birthYear}/${birthMonth}/${birthDay}`;
      const pwErr = validatePasswordStrength(regPassword);
      if (pwErr) {
        setError(pwErr);
        setLoading(false);
        return;
      }
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          username: regUsername,
          password: regPassword,
          confirmPassword,
          birthDateShamsi,
          email: email.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "خطا در ثبت‌نام");

      window.location.href = nextPath.startsWith("/") ? nextPath : "/";
    } catch (err) {
      setError(err instanceof Error ? err.message : "خطا در ارتباط با سرور");
    } finally {
      setLoading(false);
    }
  }

  function handleGoogleAuth() {
    const safeNext = nextPath.startsWith("/") ? nextPath : "/";
    router.push(`/api/auth/google?next=${encodeURIComponent(safeNext)}`);
  }

  return (
    <main className="auth-theme min-h-[calc(100vh-5rem)] py-10 sm:py-14 px-4 sm:px-6 relative overflow-hidden flex items-center justify-center">
      <style>{`
        .auth-theme {
          --au-glow: rgba(213, 173, 104, 0.24);
          --au-badge-bg: rgba(255, 253, 249, 0.94);
          --au-badge-border: rgba(213, 173, 104, 0.5);
          --au-badge-text: #641E2B;
          --au-pomegranate: #A83246;
          --au-title: #641E2B;
          --au-subtitle: #5E4A43;
          --au-meta: #8A6B52;
          --au-surface: #FFFBF3;
          --au-card: #FFFFFF;
          --au-border: rgba(213, 173, 104, 0.42);
          --au-ink: #3A1E24;
          --au-input-bg: #FFFDF9;
          --au-input-border: rgba(213, 173, 104, 0.48);
          --au-shadow: 0 26px 65px -20px rgba(74, 20, 30, 0.22);
          --au-google-bg: #FFFFFF;
          --au-google-hover: #FAF2E3;
        }

        html.dark .auth-theme {
          --au-glow: rgba(213, 173, 104, 0.14);
          --au-badge-bg: rgba(36, 19, 25, 0.92);
          --au-badge-border: rgba(213, 173, 104, 0.35);
          --au-badge-text: #F2CC8B;
          --au-pomegranate: #E56B7F;
          --au-title: #F8E7D2;
          --au-subtitle: #CBB8AE;
          --au-meta: #C5A47A;
          --au-surface: #1C1116;
          --au-card: #24141A;
          --au-border: rgba(213, 173, 104, 0.26);
          --au-ink: #F5E8DC;
          --au-input-bg: #160D11;
          --au-input-border: rgba(213, 173, 104, 0.3);
          --au-shadow: 0 28px 80px -18px rgba(0, 0, 0, 0.72);
          --au-google-bg: #24141A;
          --au-google-hover: #311B23;
        }

        .auth-theme .au-input {
          background-color: var(--au-input-bg);
          border: 1px solid var(--au-input-border);
          color: var(--au-ink);
        }
        .auth-theme .au-input::placeholder {
          color: var(--au-meta);
          opacity: 0.72;
        }
        .auth-theme .au-input:focus {
          outline: none;
          border-color: #D5AD68;
          box-shadow: 0 0 0 3px rgba(213, 173, 104, 0.22);
        }
        .auth-theme .au-google-btn {
          background-color: var(--au-google-bg);
          border: 1px solid var(--au-border);
          color: var(--au-title);
        }
        .auth-theme .au-google-btn:hover {
          background-color: var(--au-google-hover);
        }
      `}</style>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[420px]"
        style={{
          background:
            "radial-gradient(ellipse 65% 55% at 50% 10%, var(--au-glow), transparent 72%)",
        }}
      />

      <div className="w-full max-w-lg relative z-10">
        <div className="text-center mb-7">
          <div
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border text-xs sm:text-sm font-medium shadow-sm mb-3"
            style={{
              backgroundColor: "var(--au-badge-bg)",
              borderColor: "var(--au-badge-border)",
              color: "var(--au-badge-text)",
            }}
          >
            <WholePomegranateIcon className="w-4 h-4" />
            <span>حساب کاربری وُنار</span>
          </div>

          <h1
            className="text-2xl sm:text-3xl font-extrabold"
            style={{ color: "var(--au-title)" }}
          >
            {mode === "login" ? "خوش برگشتی به دورهمی یلدا" : "به جمع یلدایی وُنار بپیوند"}
          </h1>
          <p
            className="text-xs sm:text-sm mt-2 leading-6"
            style={{ color: "var(--au-subtitle)" }}
          >
            {mode === "login"
              ? "برای ارسال عکس یلدایی، شرکت در مسابقات و بازی اسم و فامیل وارد شو."
              : "با یک حساب کاربری در تمام مسابقات، گالری عکس و بازی‌های شب یلدا شرکت کن."}
          </p>
        </div>

        {/* کارت اصلی ورود / ثبت‌نام */}
        <section
          className="rounded-[28px] border p-6 sm:p-8"
          style={{
            backgroundColor: "var(--au-surface)",
            borderColor: "var(--au-border)",
            boxShadow: "var(--au-shadow)",
          }}
        >
          {/* تب جابه‌جایی ورود و ثبت‌نام */}
          <div
            className="grid grid-cols-2 gap-2 p-1.5 rounded-2xl border mb-6"
            style={{
              backgroundColor: "var(--au-input-bg)",
              borderColor: "var(--au-border)",
            }}
          >
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError(null);
              }}
              className="inline-flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold transition-all cursor-pointer"
              style={
                mode === "login"
                  ? {
                      background: "linear-gradient(270deg, #7C2233 0%, #5E1624 100%)",
                      color: "#FFF8EC",
                    }
                  : { color: "var(--au-subtitle)" }
              }
            >
              <LogIn className="w-4 h-4" />
              <span>ورود</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMode("register");
                setError(null);
              }}
              className="inline-flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold transition-all cursor-pointer"
              style={
                mode === "register"
                  ? {
                      background: "linear-gradient(270deg, #7C2233 0%, #5E1624 100%)",
                      color: "#FFF8EC",
                    }
                  : { color: "var(--au-subtitle)" }
              }
            >
              <UserPlus className="w-4 h-4" />
              <span>ثبت‌نام</span>
            </button>
          </div>

          {error && (
            <div className="mb-5 rounded-2xl border border-red-400/50 bg-red-500/10 px-4 py-3 text-xs sm:text-sm text-red-600 leading-6">
              {error}
            </div>
          )}

          {/* دکمه ورود/ثبت‌نام با گوگل (در هر دو حالت فعال) */}
          <button
            type="button"
            onClick={handleGoogleAuth}
            className="au-google-btn w-full inline-flex items-center justify-center gap-3 py-3 px-4 rounded-xl text-sm font-bold transition-colors cursor-pointer"
          >
            <GoogleIcon />
            <span>
              {mode === "login" ? "ورود سریع با حساب گوگل" : "ثبت‌نام سریع با حساب گوگل"}
            </span>
          </button>

          <div className="my-5 flex items-center gap-3">
            <span className="h-px flex-1 bg-[#D5AD68]/35" />
            <span className="text-xs" style={{ color: "var(--au-meta)" }}>
              یا با نام کاربری
            </span>
            <span className="h-px flex-1 bg-[#D5AD68]/35" />
          </div>

          {mode === "login" ? (
            /* ================= فرم ورود ================= */
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label
                  className="block text-xs font-bold mb-1.5"
                  style={{ color: "var(--au-title)" }}
                >
                  نام کاربری
                </label>
                <div className="relative">
                  <AtSign
                    className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2"
                    style={{ color: "var(--au-meta)" }}
                  />
                  <input
                    type="text"
                    dir="ltr"
                    required
                    value={loginUsername}
                    onChange={(e) => setLoginUsername(e.target.value)}
                    placeholder="username"
                    className="au-input w-full rounded-xl py-3 pr-10 pl-4 text-sm text-left"
                  />
                </div>
              </div>

              <div>
                <label
                  className="block text-xs font-bold mb-1.5"
                  style={{ color: "var(--au-title)" }}
                >
                  رمز عبور
                </label>
                <div className="relative">
                  <Lock
                    className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2"
                    style={{ color: "var(--au-meta)" }}
                  />
                  <input
                    type={showLoginPass ? "text" : "password"}
                    dir="ltr"
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="••••••••"
                    className="au-input w-full rounded-xl py-3 pr-10 pl-10 text-sm text-left"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPass((v) => !v)}
                    className="absolute left-3 top-1/2 -translate-y-1/2 opacity-70 hover:opacity-100 cursor-pointer"
                    style={{ color: "var(--au-meta)" }}
                    aria-label="نمایش رمز عبور"
                  >
                    {showLoginPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-2 inline-flex items-center justify-center gap-2 py-3.5 rounded-xl bg-gradient-to-l from-[#7C2233] to-[#5E1624] hover:from-[#8D283B] hover:to-[#6E1A2A] text-[#FFF8EC] font-bold text-sm shadow-md transition-all disabled:opacity-60 cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>{loading ? "در حال بررسی..." : "ورود به حساب کاربری"}</span>
              </button>
            </form>
          ) : (
            /* ================= فرم ثبت‌نام ================= */
            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <label
                  className="block text-xs font-bold mb-1.5"
                  style={{ color: "var(--au-title)" }}
                >
                  نام و نام خانوادگی
                </label>
                <div className="relative">
                  <User
                    className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2"
                    style={{ color: "var(--au-meta)" }}
                  />
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={60}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="مثلاً: سارا محمدی"
                    className="au-input w-full rounded-xl py-3 pr-10 pl-4 text-sm"
                  />
                </div>
              </div>

              <div>
                <label
                  className="block text-xs font-bold mb-1.5"
                  style={{ color: "var(--au-title)" }}
                >
                  نام کاربری (انگلیسی، برای ورودهای بعدی)
                </label>
                <div className="relative">
                  <AtSign
                    className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2"
                    style={{ color: "var(--au-meta)" }}
                  />
                  <input
                    type="text"
                    dir="ltr"
                    required
                    minLength={3}
                    maxLength={30}
                    value={regUsername}
                    onChange={(e) => setRegUsername(e.target.value)}
                    placeholder="sara_yalda"
                    className="au-input w-full rounded-xl py-3 pr-10 pl-4 text-sm text-left"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    className="block text-xs font-bold mb-1.5"
                    style={{ color: "var(--au-title)" }}
                  >
                    رمز عبور
                  </label>
                  <div className="relative">
                    <Lock
                      className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2"
                      style={{ color: "var(--au-meta)" }}
                    />
                    <input
                      type={showRegPass ? "text" : "password"}
                      dir="ltr"
                      required
                      minLength={8}
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      placeholder="حداقل ۸ کاراکتر"
                      className="au-input w-full rounded-xl py-3 pr-10 pl-9 text-sm text-left"
                    />
                    <button
                      type="button"
                      onClick={() => setShowRegPass((v) => !v)}
                      className="absolute left-3 top-1/2 -translate-y-1/2 opacity-70 cursor-pointer"
                      style={{ color: "var(--au-meta)" }}
                    >
                      {showRegPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    className="block text-xs font-bold mb-1.5"
                    style={{ color: "var(--au-title)" }}
                  >
                    تکرار رمز عبور
                  </label>
                  <div className="relative">
                    <Lock
                      className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2"
                      style={{ color: "var(--au-meta)" }}
                    />
                    <input
                      type={showRegPass ? "text" : "password"}
                      dir="ltr"
                      required
                      minLength={8}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="تکرار رمز"
                      className="au-input w-full rounded-xl py-3 pr-10 pl-4 text-sm text-left"
                    />
                  </div>
                </div>
              </div>

              {/* تاریخ تولد شمسی */}
              <div>
                <label
                  className="flex items-center gap-1.5 text-xs font-bold mb-1.5"
                  style={{ color: "var(--au-title)" }}
                >
                  <Calendar className="w-3.5 h-3.5" style={{ color: "var(--au-pomegranate)" }} />
                  <span>تاریخ تولد (شمسی)</span>
                </label>
                <div className="grid grid-cols-3 gap-2.5">
                  <select
                    value={birthDay}
                    onChange={(e) => setBirthDay(e.target.value)}
                    className="au-input rounded-xl py-2.5 px-3 text-sm"
                    aria-label="روز تولد"
                  >
                    {days.map((d) => (
                      <option key={d} value={d}>
                        {toPersianDigits(Number(d))}
                      </option>
                    ))}
                  </select>

                  <select
                    value={birthMonth}
                    onChange={(e) => setBirthMonth(e.target.value)}
                    className="au-input rounded-xl py-2.5 px-3 text-sm"
                    aria-label="ماه تولد"
                  >
                    {SHAMSI_MONTHS.map((m) => (
                      <option key={m.value} value={m.value}>
                        {m.label}
                      </option>
                    ))}
                  </select>

                  <select
                    value={birthYear}
                    onChange={(e) => setBirthYear(e.target.value)}
                    className="au-input rounded-xl py-2.5 px-3 text-sm"
                    aria-label="سال تولد"
                  >
                    {years.map((y) => (
                      <option key={y} value={y}>
                        {toPersianDigits(y)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* ایمیل اختیاری برای اطلاع‌رسانی برنده شدن */}
              <div>
                <label
                  className="block text-xs font-bold mb-1.5"
                  style={{ color: "var(--au-title)" }}
                >
                  ایمیل <span className="font-normal opacity-75">(اختیاری — برای اطلاع‌رسانی در صورت برنده شدن در قرعه‌کشی و مسابقات)</span>
                </label>
                <div className="relative">
                  <Mail
                    className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2"
                    style={{ color: "var(--au-meta)" }}
                  />
                  <input
                    type="email"
                    dir="ltr"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="au-input w-full rounded-xl py-3 pr-10 pl-4 text-sm text-left"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-2 inline-flex items-center justify-center gap-2 py-3.5 rounded-xl bg-gradient-to-l from-[#7C2233] to-[#5E1624] hover:from-[#8D283B] hover:to-[#6E1A2A] text-[#FFF8EC] font-bold text-sm shadow-md transition-all disabled:opacity-60 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>{loading ? "در حال ساخت حساب..." : "تکمیل ثبت‌نام و ورود"}</span>
              </button>
            </form>
          )}
        </section>
      </div>
    </main>
  );
}

export default function AuthPage() {
  return (
    <Suspense fallback={<div className="min-h-[60vh]" />}>
      <AuthPageContent />
    </Suspense>
  );
}
