import Link from "next/link";
import {
  Sparkles,
  Camera,
  HelpCircle,
  Users,
  BookOpen,
  Lightbulb,
  Mail,
  ArrowLeft,
  Trophy,
  Clock,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getContestSettingsMap } from "@/lib/settings";
import { formatPersianDate } from "@/lib/persian";
import { YaldaHero } from "@/components/YaldaHero";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [settings, latestPhotos, photoCount, riddlePlayers] = await Promise.all([
    getContestSettingsMap(),
    prisma.photoSubmission.findMany({
      where: { status: "APPROVED" },
      orderBy: { createdAt: "desc" },
      take: 6,
      select: {
        id: true,
        title: true,
        imageUrl: true,
        user: { select: { displayName: true } },
      },
    }),
    prisma.photoSubmission.count({ where: { status: "APPROVED" } }),
    prisma.riddleScore.count(),
  ]);

  const photoActive = settings.photo_contest_active !== "false";
  const riddleActive = settings.riddle_contest_active !== "false";

  return (
    <div className="yalda-pattern w-full">
      {/* هیرو جدید و انیمیشن‌دار */}
      <YaldaHero photoCount={photoCount} riddlePlayers={riddlePlayers} />

      {/* مسابقه‌های اصلی — تمام‌عرض */}
      <section className="w-full px-4 py-12 sm:px-8 lg:px-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <span className="text-xs font-bold text-vonar-pomegranate">دو مسابقه، دو برنده</span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-vonar-crimson mt-1">
              مسابقه‌های اصلی یلدای وُنار
            </h2>
          </div>
          {settings.photo_contest_end_at && (
            <div className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs sm:text-sm text-vonar-muted border border-[#E9DCCB]">
              <Clock className="h-4 w-4 text-vonar-pomegranate" />
              <span>مهلت شرکت تا: {formatPersianDate(settings.photo_contest_end_at)}</span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="card-vonar p-7 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <div className="h-12 w-12 rounded-2xl bg-vonar-crimson/10 text-vonar-crimson flex items-center justify-center">
                  <Camera className="h-6 w-6" />
                </div>
                <span
                  className={`rounded-full px-3.5 py-1 text-xs font-semibold ${
                    photoActive
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      : "bg-gray-100 text-gray-600"
                  }`}
                >
                  {photoActive ? "در حال برگزاری" : "بسته شده"}
                </span>
              </div>
              <h3 className="mt-4 text-xl font-bold text-vonar-ink">مسابقه عکس یلدایی</h3>
              <p className="mt-2 text-sm sm:text-base leading-7 text-vonar-muted">
                عکس یلداییت رو با ما به اشتراک بذار! پس از تأیید مدیر در گالری عمومی نمایش داده
                می‌شه و یک برنده به قید قرعه از میان عکس‌های واجد شرایط انتخاب می‌شه.
              </p>
            </div>
            <div className="mt-6 flex items-center justify-between border-t border-[#F0E6D8] pt-4">
              <span className="text-xs sm:text-sm text-vonar-muted flex items-center gap-1.5">
                <Trophy className="h-4 w-4 text-vonar-gold" />
                {photoCount} عکس تأییدشده در گالری
              </span>
              <Link href="/photo-contest" className="btn-primary text-xs sm:text-sm">
                ارسال عکس و گالری
                <ArrowLeft className="h-4 w-4" />
              </Link>
            </div>
          </div>

          <div className="card-vonar p-7 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <div className="h-12 w-12 rounded-2xl bg-vonar-green/10 text-vonar-green flex items-center justify-center">
                  <HelpCircle className="h-6 w-6" />
                </div>
                <span
                  className={`rounded-full px-3.5 py-1 text-xs font-semibold ${
                    riddleActive
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      : "bg-gray-100 text-gray-600"
                  }`}
                >
                  {riddleActive ? "در حال برگزاری" : "بسته شده"}
                </span>
              </div>
              <h3 className="mt-4 text-xl font-bold text-vonar-ink">مسابقه چیستان</h3>
              <p className="mt-2 text-sm sm:text-base leading-7 text-vonar-muted">
                فکر می‌کنی بتونی رکورد چیستان‌ها رو بزنی؟ به هر چیستان درست ۱۰ امتیاز تعلق
                می‌گیره و شرکت‌کننده‌ای که بالاترین امتیاز نهایی رو بیاره برنده جایزه می‌شه.
              </p>
            </div>
            <div className="mt-6 flex items-center justify-between border-t border-[#F0E6D8] pt-4">
              <span className="text-xs sm:text-sm text-vonar-muted flex items-center gap-1.5">
                <Trophy className="h-4 w-4 text-vonar-gold" />
                {riddlePlayers} شرکت‌کننده در جدول امتیازات
              </span>
              <Link href="/riddles" className="btn-green text-xs sm:text-sm">
                شروع چیستان و جدول
                <ArrowLeft className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* بخش‌های سایت — تمام‌عرض */}
      <section className="w-full px-4 py-4 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <Link href="/hafez" className="card-vonar p-7 hover:-translate-y-0.5 hover:border-vonar-crimson/40">
            <Sparkles className="h-8 w-8 text-vonar-pomegranate" />
            <h3 className="mt-4 text-lg font-bold text-vonar-ink">فال حافظ</h3>
            <p className="mt-2 text-sm text-vonar-muted leading-7">
              یه نیت کن و فال امشبت رو از مجموعه اشعار معتبر حافظ با تفسیر روان بگیر.
            </p>
          </Link>

          <Link href="/game" className="card-vonar p-7 hover:-translate-y-0.5 hover:border-vonar-green/40">
            <Users className="h-8 w-8 text-vonar-green" />
            <h3 className="mt-4 text-lg font-bold text-vonar-ink">بازی آنلاین اسم و فامیل</h3>
            <p className="mt-2 text-sm text-vonar-muted leading-7">
              رفیقات رو با کد اتاق دعوت کن (۲ تا ۱۰ نفر) و به صورت زنده امتیاز جمع کنید!
            </p>
          </Link>

          <Link href="/poetry" className="card-vonar p-7 hover:-translate-y-0.5 hover:border-vonar-gold">
            <BookOpen className="h-8 w-8 text-vonar-crimson" />
            <h3 className="mt-4 text-lg font-bold text-vonar-ink">اشعار و ادبیات یلدا</h3>
            <p className="mt-2 text-sm text-vonar-muted leading-7">
              گزیده اشعار حافظ، سعدی، مولانا و جملات کوتاه ادبی ویژه شب چله.
            </p>
          </Link>

          <Link href="/facts" className="card-vonar p-7 hover:-translate-y-0.5 hover:border-vonar-gold">
            <Lightbulb className="h-8 w-8 text-vonar-gold" />
            <h3 className="mt-4 text-lg font-bold text-vonar-ink">دانستنی‌ها و چیستان سنتی</h3>
            <p className="mt-2 text-sm text-vonar-muted leading-7">
              آداب و رسوم شهرهای ایران، قصه‌های شب چله و نمادهای انار و هندوانه.
            </p>
          </Link>

          <Link href="/cards" className="card-vonar p-7 hover:-translate-y-0.5 hover:border-vonar-pomegranate/40">
            <Mail className="h-8 w-8 text-vonar-pomegranate" />
            <h3 className="mt-4 text-lg font-bold text-vonar-ink">کارت تبریک یلدایی</h3>
            <p className="mt-2 text-sm text-vonar-muted leading-7">
              کارت‌های آماده با هویت بصری وُنار رو شخصی‌سازی، دانلود و با عزیزانت شریک شو.
            </p>
          </Link>

          <Link href="/about" className="card-vonar p-7 bg-vonar-cream-deep/40 hover:-translate-y-0.5">
            <img src="/vonar-logo.png" alt="وُنار" className="h-9 w-auto object-contain" />
            <h3 className="mt-4 text-lg font-bold text-vonar-crimson">درباره وُنار و vo.</h3>
            <p className="mt-2 text-sm text-vonar-muted leading-7">
              داستان شکل‌گیری جشن آنلاین وُنار و پیام تبریک تیم vo. برای شب یلدا.
            </p>
          </Link>
        </div>
      </section>

      {/* آخرین عکس‌های تأییدشده — تمام‌عرض */}
      <section className="w-full px-4 py-12 sm:px-8 lg:px-12">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-xl sm:text-2xl font-extrabold text-vonar-crimson">
            آخرین عکس‌های تأییدشده یلدایی
          </h2>
          <Link href="/photo-contest" className="text-sm font-semibold text-vonar-pomegranate hover:underline">
            مشاهده همه عکس‌ها ←
          </Link>
        </div>

        {latestPhotos.length === 0 ? (
          <div className="card-vonar w-full p-10 text-center">
            <p className="text-sm sm:text-base text-vonar-muted">
              هنوز عکسی در گالری منتشر نشده؛ اولین نفری باش که عکس یلداییش رو ثبت می‌کنه!
            </p>
            <Link href="/photo-contest" className="btn-primary mt-5">
              ارسال اولین عکس یلدایی
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-5">
            {latestPhotos.map((photo) => (
              <Link
                key={photo.id}
                href="/photo-contest"
                className="group overflow-hidden rounded-2xl bg-white border border-[#E9DCCB] shadow-xs"
              >
                <div className="aspect-square overflow-hidden bg-vonar-cream">
                  <img
                    src={photo.imageUrl}
                    alt={photo.title || "عکس یلدایی"}
                    className="h-full w-full object-cover group-hover:scale-105 transition duration-300"
                  />
                </div>
                <div className="p-3">
                  <p className="truncate text-xs sm:text-sm font-bold text-vonar-ink">
                    {photo.title || "خاطره یلدایی"}
                  </p>
                  <p className="truncate text-xs text-vonar-muted">{photo.user.displayName}</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}