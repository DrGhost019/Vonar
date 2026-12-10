import Link from "next/link";
import { ScrollText, Camera, Code2, Trophy, AlertTriangle, ArrowRight } from "lucide-react";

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
              هر حساب کاربری مجاز به ارسال یک عکس مرتبط با حال‌وهوای شب یلدا است. تصاویر نامناسب، تبلیغاتی یا مغایر با شئونات توسط تیم مدیریت رد یا حذف می‌شوند. با ثبت تیک رضایت انتشار، اجازه می‌دهید تصویر شما پس از تأیید همراه با نام نمایشی‌تان در گالری عمومی وُنار نمایش داده شود.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-extrabold text-[var(--lg-title)] flex items-center gap-2">
              <Code2 className="h-4 w-4 text-[var(--lg-accent)]" />
              ۲. قوانین و مالکیت فکری هکاتون یلداتون
            </h2>
            <p className="text-[var(--lg-muted)]">
              شرکت در یلداتون به صورت فردی است. مالکیت فکری کدهای نوشته‌شده متعلق به خود شرکت‌کننده باقی می‌ماند؛ اما ارسال کد کپی‌شده یا تقلب در مهلت‌ها موجب رد شدن پروژه و حذف از جدول نهایی خواهد شد.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-extrabold text-[var(--lg-title)] flex items-center gap-2">
              <Trophy className="h-4 w-4 text-[var(--lg-accent)]" />
              ۳. انتخاب برندگان و دریافت جایزه
            </h2>
            <p className="text-[var(--lg-muted)]">
              برنده مسابقه عکس از میان شرکت‌کنندگان تأییدشده با قرعه‌کشی تصادفی امن انتخاب می‌شود و برگزیده یلداتون بر اساس بالاترین امتیاز نهایی داوری (ضربدر ضریب موضوع) معرفی خواهد شد. هماهنگی تحویل جایزه از طریق ایمیل ثبت‌شده انجام می‌شود.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-extrabold text-[var(--lg-title)] flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-[var(--lg-accent)]" />
              ۴. رسیدگی به اعتراض‌ها
            </h2>
            <p className="text-[var(--lg-muted)]">
              در صورت داشتن هرگونه ابهام یا اعتراض درباره داوری یا نتایج، می‌توانید حداکثر تا ۴۸ ساعت پس از اعلام نتایج از طریق ایمیل{" "}
              <a href="mailto:voinnovation@gmail.com" dir="ltr" className="font-mono underline text-[var(--lg-title)]">
                voinnovation@gmail.com
              </a>{" "}
              با تیم داوری <span dir="ltr" className="font-mono font-bold">vo.</span> در ارتباط باشید.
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
