import Link from "next/link";
import { Heart, Sparkles, ShieldCheck } from "lucide-react";

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div className="card-vonar p-8 sm:p-10 text-center space-y-5">
        <img
          src="/vonar-logo.png"
          alt="لوگوی وُنار"
          className="mx-auto h-28 w-auto object-contain"
        />
        <h1 className="text-3xl font-extrabold text-vonar-crimson">درباره وُنار</h1>
        <p className="text-sm sm:text-base leading-8 text-vonar-ink max-w-2xl mx-auto">
          <strong>وُنار</strong> یک تجربه دیجیتال و مناسبتی برای جشن آنلاین شب یلدا است که توسط
          تیم <strong>vo. (وُ)</strong> طراحی و اجرا شده است. هدف ما ساختن فضایی مدرن، امن و در
          عین حال گرم و صمیمی است تا کنار هم فال حافظ بگیریم، خاطرات یلدایی‌مان را به اشتراک
          بگذاریم، در مسابقات شرکت کنیم و با دوستانمان اسم و فامیل بازی کنیم.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="card-vonar p-6 space-y-2">
          <Sparkles className="h-6 w-6 text-vonar-pomegranate" />
          <h2 className="font-bold text-vonar-ink">تجربه فرهنگی متفاوت</h2>
          <p className="text-xs leading-6 text-vonar-muted">
            ترکیب هویت اصیل شب چله با طراحی مینیمال، خوانا و سازگار با موبایل و دسکتاپ.
          </p>
        </div>
        <div className="card-vonar p-6 space-y-2">
          <Heart className="h-6 w-6 text-vonar-crimson" />
          <h2 className="font-bold text-vonar-ink">صمیمی و برای همه</h2>
          <p className="text-xs leading-6 text-vonar-muted">
            مخاطب وُنار عموم مردم است؛ ورود ساده، لحن خودمانی و سرگرمی برای همه سنین.
          </p>
        </div>
        <div className="card-vonar p-6 space-y-2">
          <ShieldCheck className="h-6 w-6 text-vonar-green" />
          <h2 className="font-bold text-vonar-ink">شفافیت و حریم خصوصی</h2>
          <p className="text-xs leading-6 text-vonar-muted">
            اطلاعات تماس کاربران کاملاً محرمانه می‌ماند و قرعه‌کشی و امتیازدهی با قوانین شفاف انجام می‌شود.
          </p>
        </div>
      </div>

      <div className="rounded-3xl bg-vonar-crimson p-8 text-white text-center space-y-4">
        <h2 className="text-xl font-bold text-vonar-gold">پیام تبریک تیم vo.</h2>
        <p className="text-sm leading-8 text-vonar-cream/90 max-w-2xl mx-auto">
          یلدایتان پر از گرما، سلامتی و لحظه‌هایی باشد که سال‌ها بعد با لبخند به یاد بیاورید.
          خوشحالیم که در بلندترین شب سال همراه ما در وُنار هستید.
        </p>
        <div className="pt-2">
          <Link href="/" className="inline-flex rounded-xl bg-vonar-gold px-6 py-2.5 text-sm font-bold text-vonar-crimson-dark">
            بازگشت به صفحه اصلی
          </Link>
        </div>
      </div>
    </div>
  );
}
