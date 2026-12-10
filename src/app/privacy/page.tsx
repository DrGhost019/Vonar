import Link from "next/link";
import { ShieldCheck, Lock, EyeOff, Trash2, Server, ArrowRight } from "lucide-react";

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
              ۱. چه اطلاعاتی دریافت و پردازش می‌شود؟
            </h2>
            <p className="text-[var(--lg-muted)]">
              هنگام ثبت‌نام یا ورود با حساب گوگل (Google OAuth 2.0)، اطلاعات ضروری شامل نام نمایشی، نام کاربری، ایمیل (در صورت ورود با گوگل یا ثبت اختیاری) و تاریخ تولد شمسی دریافت می‌شود. رمز عبور شما به صورت یک‌طرفه با الگوریتم bcrypt هش شده و هرگز به شکل متن ساده ذخیره نمی‌شود. همچنین برای حفظ امنیت و جلوگیری از سوءاستفاده، نشانی IP و گزارش فعالیت‌های مدیریتی (Audit Logs) به صورت موقت ثبت می‌شوند.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-extrabold text-[var(--lg-title)] flex items-center gap-2">
              <Server className="h-4 w-4 text-[var(--lg-accent)]" />
              ۲. کوکی‌ها و نشست‌های ورود (Cookies & Sessions)
            </h2>
            <p className="text-[var(--lg-muted)]">
              وُنار صرفاً از کوکی‌های امن <span dir="ltr" className="font-mono">HttpOnly</span> برای احراز هویت و حفظ نشست کاربری شما استفاده می‌کند و هیچ کوکی تبلیغاتی یا ردیابی شخص ثالثی روی مرورگر شما قرار نمی‌دهد.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-extrabold text-[var(--lg-title)] flex items-center gap-2">
              <EyeOff className="h-4 w-4 text-[var(--lg-accent)]" />
              ۳. چه اطلاعاتی عمومی نمایش داده می‌شوند؟
            </h2>
            <p className="text-[var(--lg-muted)]">
              ایمیل، تاریخ تولد و اطلاعات حساب شما هرگز در سایت عمومی نمایش داده نمی‌شوند و دسترسی به ایمیل در پنل مدیریت فقط برای هماهنگی با برندگان مجاز است. در گالری عکس یلدایی و جدول برگزیدگان یلداتون، فقط نام نمایشی (و برای یلداتون لینک مخزن عمومی گیت‌هاب خودتان) پس از تأیید مدیر منتشر می‌شود.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-extrabold text-[var(--lg-title)] flex items-center gap-2">
              <Trash2 className="h-4 w-4 text-[var(--lg-accent)]" />
              ۴. مدت نگهداری و درخواست حذف اطلاعات
            </h2>
            <p className="text-[var(--lg-muted)]">
              اطلاعات و تصاویر ارسالی تا پایان رویداد یلدا ۱۴۰۵ و دوره اعلام نتایج و پشتیبانی جوایز نگهداری می‌شوند و پس از آن داده‌های غیرضروری پاک‌سازی خواهند شد. هر زمان بخواهید می‌توانید از طریق ایمیل{" "}
              <a href="mailto:voinnovation@gmail.com" dir="ltr" className="font-mono underline text-[var(--lg-title)]">
                voinnovation@gmail.com
              </a>{" "}
              درخواست حذف عکس، داده‌ها یا حساب کاربری خود را ثبت کنید تا حداکثر ظرف ۷۲ ساعت رسیدگی شود.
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
