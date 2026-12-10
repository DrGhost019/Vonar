import Link from "next/link";
import { ShieldCheck, Lock, EyeOff, Trash2, ArrowRight } from "lucide-react";

export default function PrivacyPage() {
  return (
    <div className="legal-theme min-h-screen py-12 px-4 sm:px-6 lg:px-8">
      <style>{`
        .legal-theme {
          --lg-bg: #F8F1E7;
          --lg-card: #FFFFFF;
          --lg-border: #E9DCCB;
          --lg-title: #641E2B;
          --lg-text: #23191B;
          --lg-muted: #6E5A5E;
          --lg-accent: #D5AD68;
          background: var(--lg-bg);
          color: var(--lg-text);
        }
        html.dark .legal-theme {
          --lg-bg: #130A0D;
          --lg-card: #24141A;
          --lg-border: #3B232C;
          --lg-title: #F8E7D2;
          --lg-text: #EFE4DC;
          --lg-muted: #C2ADB3;
          --lg-accent: #F2CC8B;
        }
      `}</style>

      <div className="mx-auto max-w-4xl space-y-8">
        <div className="text-center space-y-3">
          <span className="inline-flex items-center gap-2 rounded-full border border-[var(--lg-border)] bg-[var(--lg-card)] px-4 py-1.5 text-xs font-bold text-[var(--lg-title)]">
            <ShieldCheck className="h-4 w-4 text-[var(--lg-accent)]" />
            حریم خصوصی و امنیت داده‌ها در وُنار
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[var(--lg-title)]">
            سیاست حفظ حریم خصوصی
          </h1>
          <p className="text-sm text-[var(--lg-muted)] max-w-2xl mx-auto leading-7">
            وُنار توسط تیم <span dir="ltr" className="font-mono font-bold">vo.</span> با احترام کامل به حریم خصوصی شرکت‌کنندگان ساخته شده است.
          </p>
        </div>

        <div className="rounded-3xl border border-[var(--lg-border)] bg-[var(--lg-card)] p-6 sm:p-8 space-y-6 text-sm leading-8">
          <section className="space-y-2">
            <h2 className="text-base font-extrabold text-[var(--lg-title)] flex items-center gap-2">
              <Lock className="h-4 w-4 text-[var(--lg-accent)]" />
              ۱. چه اطلاعاتی دریافت می‌شود؟
            </h2>
            <p className="text-[var(--lg-muted)]">
              هنگام ثبت‌نام یا ورود با گوگل، فقط اطلاعات ضروری شامل نام نمایشی، نام کاربری، ایمیل (در صورت ورود با گوگل یا ثبت اختیاری) و تاریخ تولد شمسی دریافت می‌شود. رمز عبور شما به صورت یک‌طرفه با الگوریتم bcrypt هش شده و هرگز به شکل متن ساده ذخیره نمی‌شود.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-extrabold text-[var(--lg-title)] flex items-center gap-2">
              <EyeOff className="h-4 w-4 text-[var(--lg-accent)]" />
              ۲. چه اطلاعاتی عمومی نمایش داده می‌شوند؟
            </h2>
            <p className="text-[var(--lg-muted)]">
              ایمیل، تاریخ تولد و اطلاعات حساب شما هرگز در سایت عمومی نمایش داده نمی‌شوند. در گالری عکس یلدایی و جدول برگزیدگان یلداتون، فقط نام نمایشی (و برای یلداتون لینک مخزن عمومی گیت‌هاب که خودتان ثبت کرده‌اید) و آن هم صرفاً پس از تأیید مدیر نمایش داده می‌شود.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-extrabold text-[var(--lg-title)] flex items-center gap-2">
              <Trash2 className="h-4 w-4 text-[var(--lg-accent)]" />
              ۳. نگهداری و درخواست حذف اطلاعات
            </h2>
            <p className="text-[var(--lg-muted)]">
              اطلاعات شرکت‌کنندگان صرفاً برای برگزاری رویداد یلدا ۱۴۰۵، داوری، قرعه‌کشی و اطلاع‌رسانی به برندگان استفاده می‌شود. هر زمان بخواهید می‌توانید از طریق ایمیل{" "}
              <a href="mailto:voinnovation@gmail.com" dir="ltr" className="font-mono underline text-[var(--lg-title)]">
                voinnovation@gmail.com
              </a>{" "}
              درخواست حذف عکس یا حساب کاربری خود را ثبت کنید.
            </p>
          </section>

          <div className="pt-4 border-t border-[var(--lg-border)] flex flex-wrap items-center justify-between gap-3">
            <Link href="/terms" className="text-xs font-bold text-[var(--lg-title)] hover:underline">
              مشاهده قوانین مسابقات ←
            </Link>
            <Link href="/" className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--lg-muted)] hover:text-[var(--lg-title)]">
              <ArrowRight className="h-3.5 w-3.5" />
              بازگشت به صفحه اصلی
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
