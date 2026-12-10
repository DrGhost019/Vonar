import Link from "next/link";
import { ScrollText, Camera, Code2, Trophy, ArrowRight } from "lucide-react";

export default function TermsPage() {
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
            <ScrollText className="h-4 w-4 text-[var(--lg-accent)]" />
            قوانین و مقررات رویداد یلدا ۱۴۰۵
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[var(--lg-title)]">
            قوانین مسابقات وُنار
          </h1>
        </div>

        <div className="rounded-3xl border border-[var(--lg-border)] bg-[var(--lg-card)] p-6 sm:p-8 space-y-6 text-sm leading-8">
          <section className="space-y-2">
            <h2 className="text-base font-extrabold text-[var(--lg-title)] flex items-center gap-2">
              <Camera className="h-4 w-4 text-[var(--lg-accent)]" />
              ۱. قوانین مسابقه عکس یلدایی
            </h2>
            <p className="text-[var(--lg-muted)]">
              هر حساب کاربری مجاز به ارسال یک عکس مرتبط با حال‌وهوای شب یلدا است. با ثبت تیک رضایت انتشار، اجازه می‌دهید تصویر شما پس از تأیید مدیر همراه با نام نمایشی‌تان در گالری عمومی وُنار منتشر شود. قرعه‌کشی فقط میان عکس‌های تأییدشده انجام می‌شود.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-extrabold text-[var(--lg-title)] flex items-center gap-2">
              <Code2 className="h-4 w-4 text-[var(--lg-accent)]" />
              ۲. قوانین هکاتون برنامه‌نویسی یلداتون
            </h2>
            <p className="text-[var(--lg-muted)]">
              شرکت در یلداتون به صورت فردی است. هر شرکت‌کننده یک موضوع انتخاب کرده و در مهلت ۷ روزه (۲۵ آذر تا ۲ دی ۱۴۰۵) لینک مخزن عمومی گیت‌هاب خود را ثبت می‌کند. امتیاز نهایی بر اساس معیارهای داوری ضربدر ضریب موضوع انتخابی محاسبه می‌شود.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-extrabold text-[var(--lg-title)] flex items-center gap-2">
              <Trophy className="h-4 w-4 text-[var(--lg-accent)]" />
              ۳. اعلام برندگان و هماهنگی جوایز
            </h2>
            <p className="text-[var(--lg-muted)]">
              نتایج نهایی و برندگان پس از پایان داوری و اجرای قرعه‌کشی در دی‌ماه ۱۴۰۵ اعلام می‌شوند و هماهنگی تحویل جایزه از طریق ایمیل ثبت‌شده در حساب کاربری انجام خواهد شد.
            </p>
          </section>

          <div className="pt-4 border-t border-[var(--lg-border)] flex flex-wrap items-center justify-between gap-3">
            <Link href="/privacy" className="text-xs font-bold text-[var(--lg-title)] hover:underline">
              مشاهده سیاست حریم خصوصی ←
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
