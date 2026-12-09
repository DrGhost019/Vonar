import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Camera,
  CheckCircle2,
  Compass,
  Gamepad2,
  Globe,
  Heart,
  Layers,
  Lightbulb,
  Mail,
  MapPin,
  Phone,
  Sparkles,
  Target,
  Trophy,
  Users,
} from "lucide-react";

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

const FEATURES = [
  {
    title: "فال حافظ",
    description:
      "یکی از زیباترین رسم‌های شب یلدا، باز کردن دیوان حافظ و گرفتن فال است. در وُنار می‌توانید فال حافظ بگیرید و لحظاتی را با شعر و ادبیات فارسی سپری کنید.",
    icon: BookOpen,
    href: "/hafez",
  },
  {
    title: "سرگرمی‌ها و بازی‌های یلدایی",
    description:
      "از بازی‌ها و رقابت‌های دوستانه گرفته تا چالش‌های تعاملی؛ وُنار تلاش می‌کند فضای شادی برای مشارکت و سرگرمی کاربران فراهم کند.",
    icon: Gamepad2,
    href: "/game",
  },
  {
    title: "چیستان‌ها و دانستنی‌های یلدایی",
    description:
      "با مجموعه‌ای از چیستان‌ها، دانستنی‌ها و روایت‌های مرتبط با شب یلدا، هم سرگرم شوید و هم با جنبه‌های مختلف فرهنگ و سنت‌های ایرانی بیشتر آشنا شوید.",
    icon: Lightbulb,
    href: "/facts",
  },
  {
    title: "گالری خاطرات یلدایی",
    description:
      "خاطرات زیبا ارزش به اشتراک گذاشتن دارند. در وُنار می‌توانید تصاویر و لحظات یلدایی خود را برای حضور در گالری ارسال کنید تا پس از بررسی و تأیید، در کنار خاطرات دیگران به نمایش گذاشته شوند.",
    icon: Camera,
    href: "/photo-contest",
  },
  {
    title: "رقابت‌ها و رویدادهای ویژه",
    description:
      "وُنار بستری برای برگزاری رقابت‌ها و فعالیت‌های مناسبتی است؛ فرصتی برای مشارکت، تعامل و تجربه هیجان در کنار دیگران.",
    icon: Trophy,
    href: "/yaldaton",
  },
];

const VALUES = [
  {
    title: "فرهنگ و هویت ایرانی",
    description:
      "ما به ارزش سنت‌ها و آیین‌های ایرانی باور داریم و تلاش می‌کنیم آن‌ها را با زبان و ابزارهای دنیای امروز زنده نگه داریم.",
    icon: Sparkles,
  },
  {
    title: "خلاقیت و نوآوری",
    description:
      "همیشه به دنبال راه‌هایی تازه برای تبدیل ایده‌های ساده به تجربه‌هایی متفاوت و جذاب هستیم.",
    icon: Lightbulb,
  },
  {
    title: "تعامل و ارتباط",
    description:
      "باور داریم تجربه‌های خوب زمانی ماندگارتر می‌شوند که بتوان آن‌ها را با دیگران به اشتراک گذاشت.",
    icon: Users,
  },
  {
    title: "سادگی و دسترس‌پذیری",
    description:
      "تلاش می‌کنیم امکانات و تجربه‌های وُنار برای همه کاربران ساده، روان و قابل استفاده باشند.",
    icon: CheckCircle2,
  },
  {
    title: "تجربه‌سازی",
    description:
      "هدف ما صرفاً ارائه چند قابلیت دیجیتال نیست؛ می‌خواهیم لحظاتی خلق کنیم که ارزش به خاطر سپردن داشته باشند.",
    icon: Heart,
  },
];

export default function AboutPage() {
  return (
    <main className="about-theme min-h-[calc(100vh-5rem)] py-8 sm:py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      <style>{`
        .about-theme {
          --ab-glow: rgba(213, 173, 104, 0.24);
          --ab-badge-bg: rgba(255, 253, 249, 0.94);
          --ab-badge-border: rgba(213, 173, 104, 0.5);
          --ab-badge-text: #641E2B;
          --ab-pomegranate: #A83246;
          --ab-title: #641E2B;
          --ab-subtitle: #5E4A43;
          --ab-meta: #8A6B52;
          --ab-surface: #FFFBF3;
          --ab-card: #FFFFFF;
          --ab-border: rgba(213, 173, 104, 0.36);
          --ab-border-strong: rgba(213, 173, 104, 0.58);
          --ab-ink: #3A1E24;
          --ab-green-text: #27533F;
          --ab-shadow: 0 18px 45px -18px rgba(74, 20, 30, 0.16);
        }

        html.dark .about-theme {
          --ab-glow: rgba(213, 173, 104, 0.14);
          --ab-badge-bg: rgba(36, 19, 25, 0.92);
          --ab-badge-border: rgba(213, 173, 104, 0.35);
          --ab-badge-text: #F2CC8B;
          --ab-pomegranate: #E56B7F;
          --ab-title: #F8E7D2;
          --ab-subtitle: #CBB8AE;
          --ab-meta: #C5A47A;
          --ab-surface: #1C1116;
          --ab-card: #24141A;
          --ab-border: rgba(213, 173, 104, 0.22);
          --ab-border-strong: rgba(213, 173, 104, 0.42);
          --ab-ink: #F5E8DC;
          --ab-green-text: #69C49D;
          --ab-shadow: 0 22px 55px -18px rgba(0, 0, 0, 0.65);
        }
      `}</style>

      {/* هاله نور گرم یلدایی */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[420px]"
        style={{
          background:
            "radial-gradient(ellipse 65% 55% at 50% 10%, var(--ab-glow), transparent 72%)",
        }}
      />

      <div className="max-w-6xl mx-auto relative z-10 space-y-10">
        {/* ================= سرصفحه ================= */}
        <header className="text-center max-w-2xl mx-auto space-y-3">
          <div
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border text-xs sm:text-sm font-medium shadow-sm"
            style={{
              backgroundColor: "var(--ab-badge-bg)",
              borderColor: "var(--ab-badge-border)",
              color: "var(--ab-badge-text)",
            }}
          >
            <WholePomegranateIcon className="w-4 h-4" />
            <span>
              درباره وُنار • اکوسیستم <span className="font-mono inline-block" dir="ltr">vo.</span>
            </span>
          </div>

          <h1
            className="text-3xl sm:text-4xl lg:text-[2.6rem] font-extrabold tracking-tight"
            style={{ color: "var(--ab-title)" }}
          >
            درباره وُنار
          </h1>
          <p
            className="text-sm sm:text-base font-semibold leading-relaxed"
            style={{ color: "var(--ab-pomegranate)" }}
          >
            وُنار؛ یک شب بلند، کلی خاطره قشنگ!
          </p>
        </header>

        {/* ================= معرفی اصلی ================= */}
        <section
          className="rounded-3xl border p-6 sm:p-10 space-y-6"
          style={{
            backgroundColor: "var(--ab-surface)",
            borderColor: "var(--ab-border-strong)",
            boxShadow: "var(--ab-shadow)",
          }}
        >
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4 sm:gap-7 w-full">
            <div className="flex justify-end">
              <img
                src="/vonar-logo.png"
                alt="لوگوی وُنار"
                className="h-24 sm:h-28 w-auto object-contain drop-shadow"
              />
            </div>
            <span
              aria-hidden="true"
              className="h-12 w-px"
              style={{ backgroundColor: "var(--ab-border-strong)" }}
            />
            <div className="flex justify-start">
              <img
                src="/vo.webp"
                alt="لوگوی vo."
                className="h-10 sm:h-12 w-auto object-contain drop-shadow"
              />
            </div>
          </div>

          <div
            className="rounded-2xl border p-5 sm:p-7 space-y-4 text-sm sm:text-base leading-8"
            style={{
              backgroundColor: "var(--ab-card)",
              borderColor: "var(--ab-border)",
              color: "var(--ab-ink)",
            }}
          >
            <p>
              وُنار یکی از پروژه‌های خلاقانه و محصولات دیجیتال اکوسیستم نوآورانه{" "}
              <span className="font-mono font-bold inline-block" dir="ltr">
                vo.
              </span>{" "}
              است که با هدف پیوند فرهنگ، فناوری و سرگرمی شکل گرفته است. این پلتفرم تلاش می‌کند با
              الهام از آیین‌ها و سنت‌های ایرانی، تجربه‌هایی متفاوت، تعاملی و به‌یادماندنی برای
              مخاطبان خلق کند.
            </p>
            <p>
              وُنار با تمرکز بر مناسبت‌هایی همچون شب یلدا، فضایی فراهم می‌کند تا افراد بتوانند در
              کنار سرگرمی و تعامل، بخشی از زیبایی‌های فرهنگ و سنت‌های ایرانی را در قالبی امروزی
              تجربه کنند.
            </p>
            <p>
              ما باور داریم که فناوری تنها ابزاری برای ساده‌تر کردن کارهای روزمره نیست؛ بلکه می‌تواند
              راهی برای نزدیک‌تر کردن آدم‌ها، زنده نگه داشتن خاطرات و خلق تجربه‌های تازه باشد. وُنار
              تلاشی در همین مسیر است.
            </p>
          </div>
        </section>

        {/* ================= داستان شکل‌گیری وُنار ================= */}
        <section
          className="rounded-3xl border p-6 sm:p-8 space-y-5"
          style={{
            backgroundColor: "var(--ab-surface)",
            borderColor: "var(--ab-border-strong)",
            boxShadow: "var(--ab-shadow)",
          }}
        >
          <div className="flex items-center gap-3">
            <span
              className="inline-flex items-center justify-center w-10 h-10 rounded-2xl border shrink-0"
              style={{
                backgroundColor: "var(--ab-card)",
                borderColor: "var(--ab-border)",
                color: "var(--ab-pomegranate)",
              }}
            >
              <BookOpen className="w-5 h-5" />
            </span>
            <h2 className="text-xl sm:text-2xl font-extrabold" style={{ color: "var(--ab-title)" }}>
              داستان شکل‌گیری وُنار
            </h2>
          </div>

          <div
            className="rounded-2xl border p-5 sm:p-6 space-y-4 text-sm sm:text-base leading-8"
            style={{
              backgroundColor: "var(--ab-card)",
              borderColor: "var(--ab-border)",
              color: "var(--ab-ink)",
            }}
          >
            <p>
              هر ایده‌ای از یک نیاز یا یک نگاه متفاوت آغاز می‌شود. وُنار نیز با این تفکر شکل گرفت
              که مناسبت‌های فرهنگی و سنتی می‌توانند فراتر از یک یادآوری ساده در تقویم باشند و به
              فرصتی برای ارتباط، شادی و تجربه‌های مشترک تبدیل شوند.
            </p>
            <p>
              شب یلدا، به‌عنوان یکی از کهن‌ترین آیین‌های ایرانی، نقطه شروع این مسیر بود. شبی که با
              حافظ‌خوانی، قصه‌گویی، دورهمی و خاطرات شیرین گره خورده است.
            </p>
            <p>
              ما تصمیم گرفتیم بخشی از این حال‌وهوای دوست‌داشتنی را به فضای دیجیتال بیاوریم؛ جایی که
              افراد بتوانند از هر نقطه‌ای در کنار یکدیگر باشند، سرگرم شوند، فال بگیرند، در چالش‌ها
              شرکت کنند و خاطرات خود را به اشتراک بگذارند.
            </p>
            <p className="font-bold" style={{ color: "var(--ab-pomegranate)" }}>
              به همین ترتیب، وُنار متولد شد؛ تجربه‌ای دیجیتال با الهام از یک سنت قدیمی و نگاهی به
              آینده.
            </p>
          </div>
        </section>

        {/* ================= چه چیزی در وُنار پیدا می‌کنید؟ ================= */}
        <section className="space-y-5">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <h2 className="text-2xl sm:text-3xl font-extrabold" style={{ color: "var(--ab-title)" }}>
              چه چیزی در وُنار پیدا می‌کنید؟
            </h2>
            <p className="text-sm sm:text-base leading-7" style={{ color: "var(--ab-subtitle)" }}>
              وُنار مجموعه‌ای از امکانات و تجربه‌های تعاملی است که با هدف ایجاد فضایی سرگرم‌کننده و
              فرهنگی طراحی شده‌اند.
            </p>
          </div>

          <div className="flex flex-wrap justify-center gap-5">
            {FEATURES.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.title}
                  href={item.href}
                  className="w-full md:w-[calc((100%-1.25rem)/2)] lg:w-[calc((100%-2.5rem)/3)] rounded-3xl border p-6 flex flex-col justify-between gap-4 transition-all duration-300 hover:-translate-y-1"
                  style={{
                    backgroundColor: "var(--ab-surface)",
                    borderColor: "var(--ab-border-strong)",
                    boxShadow: "var(--ab-shadow)",
                  }}
                >
                  <div className="space-y-3">
                    <span
                      className="inline-flex items-center justify-center w-10 h-10 rounded-2xl border"
                      style={{
                        backgroundColor: "var(--ab-card)",
                        borderColor: "var(--ab-border)",
                        color: "var(--ab-pomegranate)",
                      }}
                    >
                      <Icon className="w-5 h-5" />
                    </span>
                    <h3 className="text-base sm:text-lg font-extrabold" style={{ color: "var(--ab-title)" }}>
                      {item.title}
                    </h3>
                    <p className="text-xs sm:text-sm leading-7" style={{ color: "var(--ab-subtitle)" }}>
                      {item.description}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* ================= مأموریت و چشم‌انداز ================= */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div
            className="rounded-3xl border p-6 sm:p-7 space-y-4"
            style={{
              backgroundColor: "var(--ab-surface)",
              borderColor: "var(--ab-border-strong)",
              boxShadow: "var(--ab-shadow)",
            }}
          >
            <div className="flex items-center gap-3">
              <span
                className="inline-flex items-center justify-center w-10 h-10 rounded-2xl border shrink-0"
                style={{
                  backgroundColor: "var(--ab-card)",
                  borderColor: "var(--ab-border)",
                  color: "var(--ab-pomegranate)",
                }}
              >
                <Target className="w-5 h-5" />
              </span>
              <h2 className="text-xl font-extrabold" style={{ color: "var(--ab-title)" }}>
                مأموریت ما
              </h2>
            </div>

            <div
              className="rounded-2xl border p-5 space-y-3 text-sm leading-7"
              style={{
                backgroundColor: "var(--ab-card)",
                borderColor: "var(--ab-border)",
                color: "var(--ab-ink)",
              }}
            >
              <p>
                مأموریت وُنار، ایجاد تجربه‌های دیجیتال خلاقانه با الهام از فرهنگ و مناسبت‌های ایرانی
                است.
              </p>
              <p>
                ما تلاش می‌کنیم با استفاده از فناوری و طراحی تجربه‌های تعاملی، سنت‌های ارزشمند را به
                نسل امروز نزدیک‌تر کنیم و فضایی بسازیم که در آن سرگرمی، یادگیری، فرهنگ و ارتباط انسانی
                در کنار یکدیگر قرار بگیرند.
              </p>
            </div>
          </div>

          <div
            className="rounded-3xl border p-6 sm:p-7 space-y-4"
            style={{
              backgroundColor: "var(--ab-surface)",
              borderColor: "var(--ab-border-strong)",
              boxShadow: "var(--ab-shadow)",
            }}
          >
            <div className="flex items-center gap-3">
              <span
                className="inline-flex items-center justify-center w-10 h-10 rounded-2xl border shrink-0"
                style={{
                  backgroundColor: "var(--ab-card)",
                  borderColor: "var(--ab-border)",
                  color: "var(--ab-green-text)",
                }}
              >
                <Compass className="w-5 h-5" />
              </span>
              <h2 className="text-xl font-extrabold" style={{ color: "var(--ab-title)" }}>
                چشم‌انداز ما
              </h2>
            </div>

            <div
              className="rounded-2xl border p-5 space-y-3 text-sm leading-7"
              style={{
                backgroundColor: "var(--ab-card)",
                borderColor: "var(--ab-border)",
                color: "var(--ab-ink)",
              }}
            >
              <p>چشم‌انداز وُنار فراتر از یک پلتفرم مناسبتی است.</p>
              <p>
                ما به دنبال توسعه فضایی هستیم که بتواند در مناسبت‌های مختلف فرهنگی و اجتماعی،
                تجربه‌هایی متناسب با حال‌وهوای هر رویداد خلق کند؛ فضایی که هر بار با ایده‌ای تازه،
                فرصتی برای تعامل، سرگرمی و ساختن خاطرات جدید فراهم آورد.
              </p>
              <p>
                هدف ما تبدیل شدن به بستری خلاق برای تجربه دیجیتال آیین‌ها، مناسبت‌ها و فرهنگ ایرانی
                است.
              </p>
            </div>
          </div>
        </section>

        {/* ================= ارزش‌های ما ================= */}
        <section className="space-y-5">
          <div className="text-center max-w-xl mx-auto">
            <h2 className="text-2xl sm:text-3xl font-extrabold" style={{ color: "var(--ab-title)" }}>
              ارزش‌های ما
            </h2>
          </div>

          <div className="flex flex-wrap justify-center gap-5">
            {VALUES.map((val) => {
              const Icon = val.icon;
              return (
                <div
                  key={val.title}
                  className="w-full sm:w-[calc((100%-1.25rem)/2)] lg:w-[calc((100%-2.5rem)/3)] rounded-3xl border p-6 space-y-3 transition-all duration-300 hover:-translate-y-0.5"
                  style={{
                    backgroundColor: "var(--ab-surface)",
                    borderColor: "var(--ab-border-strong)",
                    boxShadow: "var(--ab-shadow)",
                  }}
                >
                  <span
                    className="inline-flex items-center justify-center w-10 h-10 rounded-2xl border"
                    style={{
                      backgroundColor: "var(--ab-card)",
                      borderColor: "var(--ab-border)",
                      color: "var(--ab-pomegranate)",
                    }}
                  >
                    <Icon className="w-5 h-5" />
                  </span>
                  <h3 className="text-base font-extrabold" style={{ color: "var(--ab-title)" }}>
                    {val.title}
                  </h3>
                  <p className="text-xs sm:text-sm leading-7" style={{ color: "var(--ab-subtitle)" }}>
                    {val.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* ================= وُنار بخشی از خانواده .VO ================= */}
        <section
          className="rounded-3xl border p-6 sm:p-8 space-y-5"
          style={{
            backgroundColor: "var(--ab-surface)",
            borderColor: "var(--ab-border-strong)",
            boxShadow: "var(--ab-shadow)",
          }}
        >
          <div className="flex items-center gap-3">
            <span
              className="inline-flex items-center justify-center w-10 h-10 rounded-2xl border shrink-0"
              style={{
                backgroundColor: "var(--ab-card)",
                borderColor: "var(--ab-border)",
                color: "var(--ab-pomegranate)",
              }}
            >
              <Layers className="w-5 h-5" />
            </span>
            <h2 className="text-xl sm:text-2xl font-extrabold" style={{ color: "var(--ab-title)" }}>
              وُنار بخشی از خانواده{" "}
              <span className="font-mono inline-block" dir="ltr">
                vo.
              </span>
            </h2>
          </div>

          <div
            className="rounded-2xl border p-5 sm:p-6 space-y-4 text-sm sm:text-base leading-8"
            style={{
              backgroundColor: "var(--ab-card)",
              borderColor: "var(--ab-border)",
              color: "var(--ab-ink)",
            }}
          >
            <p>
              وُنار یکی از پروژه‌ها و محصولات اکوسیستم نوآورانه{" "}
              <span className="font-mono font-bold inline-block" dir="ltr">
                vo.
              </span>{" "}
              است؛ مجموعه‌ای دانشجومحور متشکل از افراد متخصص، تیم‌های خلاق و پروژه‌هایی در حوزه‌های
              متنوع.
            </p>
            <p>
              <span className="font-mono font-bold inline-block" dir="ltr">
                vo.
              </span>{" "}
              با هدف پیوند دادن تخصص‌ها، توسعه ایده‌ها و خلق محصولات و خدمات کاربردی فعالیت می‌کند.
              این اکوسیستم حوزه‌هایی همچون فناوری، برنامه‌نویسی، آموزش، رسانه، کسب‌وکار، مدیریت،
              امور مالی، رویداد و فعالیت‌های اجتماعی را در بر می‌گیرد.
            </p>
            <p>
              وُنار نیز به‌عنوان یکی از محصولات این مجموعه، با بهره‌گیری از ظرفیت‌های فنی، خلاقانه و
              اجرایی{" "}
              <span className="font-mono font-bold inline-block" dir="ltr">
                vo.
              </span>{" "}
              توسعه یافته است.
            </p>
            <p>
              ما در وُنار بخشی از یک مسیر بزرگ‌تر هستیم؛ مسیری که در آن هر ایده می‌تواند نقطه شروع یک
              تجربه تازه باشد.
            </p>
            <p>
              برای آشنایی بیشتر با اکوسیستم{" "}
              <span className="font-mono font-bold inline-block" dir="ltr">
                vo.
              </span>{" "}
              و سایر پروژه‌های آن می‌توانید به{" "}
              <a
                href="https://voinnovation.ir"
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold underline underline-offset-4"
                style={{ color: "var(--ab-pomegranate)" }}
              >
                وب‌سایت رسمی این مجموعه
              </a>{" "}
              مراجعه کنید.
            </p>
          </div>

          <div
            className="rounded-2xl border px-5 py-4 text-center text-sm sm:text-base font-extrabold"
            style={{
              backgroundColor: "var(--ab-card)",
              borderColor: "var(--ab-badge-border)",
              color: "var(--ab-badge-text)",
            }}
          >
            <span className="font-mono inline-block" dir="ltr">
              vo.
            </span>{" "}
            ؛ فراتر از یک تیم، آغاز یک اکوسیستم.
          </div>
        </section>

        {/* ================= راه‌های ارتباط با ما ================= */}
        <section
          className="rounded-3xl border p-6 sm:p-8 space-y-6"
          style={{
            backgroundColor: "var(--ab-surface)",
            borderColor: "var(--ab-border-strong)",
            boxShadow: "var(--ab-shadow)",
          }}
        >
          <div className="space-y-2">
            <h2 className="text-xl sm:text-2xl font-extrabold" style={{ color: "var(--ab-title)" }}>
              راه‌های ارتباط با ما
            </h2>
            <p className="text-sm font-bold" style={{ color: "var(--ab-pomegranate)" }}>
              حرف‌های شما برای ما ارزشمند است!
            </p>
            <p className="text-sm leading-7" style={{ color: "var(--ab-subtitle)" }}>
              وُنار برای بهتر شدن به همراهی و نظرات شما نیاز دارد. اگر پیشنهادی برای بهبود امکانات
              دارید، با مشکلی در استفاده از پلتفرم مواجه شده‌اید یا علاقه‌مند به همکاری با ما هستید،
              می‌توانید از راه‌های ارتباطی زیر با ما در تماس باشید.
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-extrabold" style={{ color: "var(--ab-title)" }}>
              ارتباط با تیم وُنار
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <a
                href="mailto:voinnovation@gmail.com"
                className="rounded-2xl border p-4 space-y-2 transition-colors hover:opacity-90"
                style={{
                  backgroundColor: "var(--ab-card)",
                  borderColor: "var(--ab-border)",
                }}
              >
                <div className="flex items-center gap-2 text-xs font-bold" style={{ color: "var(--ab-pomegranate)" }}>
                  <Mail className="w-4 h-4" />
                  <span>ایمیل</span>
                </div>
                <p className="text-xs sm:text-sm font-mono break-all" dir="ltr" style={{ color: "var(--ab-ink)" }}>
                  voinnovation@gmail.com
                </p>
              </a>

              <a
                href="tel:09180100920"
                className="rounded-2xl border p-4 space-y-2 transition-colors hover:opacity-90"
                style={{
                  backgroundColor: "var(--ab-card)",
                  borderColor: "var(--ab-border)",
                }}
              >
                <div className="flex items-center gap-2 text-xs font-bold" style={{ color: "var(--ab-pomegranate)" }}>
                  <Phone className="w-4 h-4" />
                  <span>تلفن</span>
                </div>
                <p className="text-xs sm:text-sm font-mono" dir="ltr" style={{ color: "var(--ab-ink)" }}>
                  09180100920
                </p>
              </a>

              <div
                className="rounded-2xl border p-4 space-y-2"
                style={{
                  backgroundColor: "var(--ab-card)",
                  borderColor: "var(--ab-border)",
                }}
              >
                <div className="flex items-center gap-2 text-xs font-bold" style={{ color: "var(--ab-pomegranate)" }}>
                  <MapPin className="w-4 h-4" />
                  <span>نشانی</span>
                </div>
                <p className="text-xs sm:text-sm leading-6" style={{ color: "var(--ab-ink)" }}>
                  مرکز نوآوری مبین، دانشگاه اراک
                </p>
              </div>

              <a
                href="https://voinnovation.ir"
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-2xl border p-4 space-y-2 transition-colors hover:opacity-90"
                style={{
                  backgroundColor: "var(--ab-card)",
                  borderColor: "var(--ab-border)",
                }}
              >
                <div className="flex items-center gap-2 text-xs font-bold" style={{ color: "var(--ab-pomegranate)" }}>
                  <Globe className="w-4 h-4" />
                  <span>وب‌سایت</span>
                </div>
                <p className="text-xs sm:text-sm font-mono break-all" dir="ltr" style={{ color: "var(--ab-ink)" }}>
                  https://voinnovation.ir
                </p>
              </a>
            </div>
          </div>
        </section>

        {/* ================= بنر پایانی ================= */}
        <section
          className="rounded-3xl border p-8 sm:p-10 text-center space-y-4 text-white"
          style={{
            background: "linear-gradient(135deg, #6E1C2D 0%, #4A111D 100%)",
            borderColor: "rgba(213, 173, 104, 0.48)",
            boxShadow: "var(--ab-shadow)",
          }}
        >
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#F2CC8B]">
            با وُنار همراه باشید!
          </h2>
          <p className="text-sm sm:text-base leading-8 text-[#FFF8EC]/90 max-w-2xl mx-auto">
            فرقی نمی‌کند برای گرفتن یک فال حافظ آمده باشید، بخواهید در یک بازی یلدایی شرکت کنید یا
            خاطره‌ای زیبا را با دیگران به اشتراک بگذارید؛ وُنار برای ساختن لحظاتی متفاوت در کنار
            شماست.
          </p>
          <p className="text-sm sm:text-base leading-8 text-[#FFF8EC]/90 max-w-2xl mx-auto">
            امیدواریم هر بار که به وُنار سر می‌زنید، چیزی برای لبخند زدن، یاد گرفتن یا به خاطر سپردن
            پیدا کنید.
          </p>
          <p className="text-sm font-bold text-[#F2CC8B] pt-1">
            با مهر، تیم وُنار | خانواده{" "}
            <span className="font-mono inline-block" dir="ltr">
              vo.
            </span>
          </p>
          <div className="pt-2">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-xl bg-[#D5AD68] px-6 py-2.5 text-sm font-extrabold text-[#3B1019] transition-opacity hover:opacity-90"
            >
              <span>بازگشت به صفحه اصلی</span>
              <ArrowRight className="w-4 h-4 rotate-180" />
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
