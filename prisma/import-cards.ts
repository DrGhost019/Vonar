import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const NEW_CARDS = [
  {
    title: "به شیرینی یک شب خاطره‌انگیز",
    subtitle: "دورهمی و خاطره",
    message:
      "امیدوارم امشب دلت به گرمای دورهمی‌ها روشن و لحظه‌هات پر از خنده و خاطره‌های قشنگ باشه.",
    themeColor: "#641E2B",
    accentColor: "#D5AD68",
    badgeText: "یلدای ۱۴۰۵ • وُنار",
  },
  {
    title: "بلندترین شب، قشنگ‌ترین آرزوها",
    subtitle: "آرزوهای روشن",
    message:
      "برات آرزو می‌کنم توی بلندترین شب سال، کوتاه‌ترین فاصله رو با آرزوهات داشته باشی و فرداهات پر از اتفاق‌های روشن باشن.",
    themeColor: "#1D3B2F",
    accentColor: "#E8C987",
    badgeText: "یلدای ۱۴۰۵ • وُنار",
  },
  {
    title: "انار دلت همیشه خندون",
    subtitle: "سرشار از امید",
    message:
      "امیدوارم مثل دونه‌های انار، لحظه‌های زندگیت پرشمار و مثل سرخیشون، دلت همیشه گرم و پرامید باشه.",
    themeColor: "#7A1F33",
    accentColor: "#F2CC8B",
    badgeText: "یلدای ۱۴۰۵ • وُنار",
  },
  {
    title: "سهم تو از یلدا، لبخند",
    subtitle: "شادی و لبخند",
    message:
      "آرزو می‌کنم امشب سهمت از دنیا چیزی جز شادی، خنده‌های از ته دل و بودن کنار آدم‌های دوست‌داشتنی نباشه.",
    themeColor: "#3D1B2E",
    accentColor: "#E8B974",
    badgeText: "یلدای ۱۴۰۵ • وُنار",
  },
  {
    title: "رفاقت به بلندای یلدا",
    subtitle: "مهر و دوستی",
    message:
      "امیدوارم چراغ رفاقت‌هات همیشه روشن بمونه و روزگار برات پر از آدم‌هایی باشه که بودنت رو قشنگ‌تر می‌کنن.",
    themeColor: "#213247",
    accentColor: "#D5AD68",
    badgeText: "یلدای ۱۴۰۵ • وُنار",
  },
  {
    title: "شب‌هات روشن، دلت آروم",
    subtitle: "آرامش و لبخند",
    message:
      "برات روزهایی رو آرزو می‌کنم که هیچ غمی مهمون دلت نباشه و هر صبح با یه خبر خوب و یه لبخند شروع بشه.",
    themeColor: "#263D34",
    accentColor: "#DFBA78",
    badgeText: "یلدای ۱۴۰۵ • وُنار",
  },
  {
    title: "بعد از هر شب، سپیده‌ای هست",
    subtitle: "طلوع و امید",
    message:
      "امیدوارم هر تاریکی که این روزها پشت سر می‌ذاری، مقدمه‌ای برای طلوع روزهای روشن‌تر و اتفاق‌های قشنگ‌تر باشه.",
    themeColor: "#2B223D",
    accentColor: "#E9C47F",
    badgeText: "یلدای ۱۴۰۵ • وُنار",
  },
  {
    title: "به رنگ سرخی انار",
    subtitle: "عشق و شکوفایی",
    message:
      "آرزو می‌کنم دلت همیشه به عشق گرم، نگاهت به فردا روشن و مسیر زندگیت پر از شکوفه‌های امید باشه.",
    themeColor: "#6E202C",
    accentColor: "#F0CA86",
    badgeText: "یلدای ۱۴۰۵ • وُنار",
  },
  {
    title: "قصه‌ات به خوشی تموم بشه",
    subtitle: "قصه‌های شب چله",
    message:
      "امیدوارم تمام فصل‌های زندگی‌ات به زیبایی قصه‌های یلدا باشن و آخر هر انتظار، اتفاقی شیرین در آغوشت بگیره.",
    themeColor: "#4B2233",
    accentColor: "#E4BE7B",
    badgeText: "یلدای ۱۴۰۵ • وُنار",
  },
  {
    title: "تو قشنگ‌ترین اتفاق زمستونی",
    subtitle: "گرمای زمستان",
    message:
      "آرزو می‌کنم گرمای عشق همیشه توی قلبت جاری باشه و هیچ سرمایی نتونه لبخند رو از روی لب‌هات بگیره.",
    themeColor: "#581D31",
    accentColor: "#F3D196",
    badgeText: "یلدای ۱۴۰۵ • وُنار",
  },
  {
    title: "یلدای من با تو روشنه",
    subtitle: "ستاره‌های زندگی",
    message:
      "کاش تمام شب‌های بلند زندگی با حضور آدم‌هایی بگذره که مثل ستاره، تاریکی رو از دلمون می‌گیرن.",
    themeColor: "#1E293B",
    accentColor: "#E5C17A",
    badgeText: "یلدای ۱۴۰۵ • وُنار",
  },
  {
    title: "آرزوهات در راهن",
    subtitle: "رویاهای تازه",
    message:
      "برات آرزو می‌کنم سال پیش روت پر از فرصت‌های تازه، قدم‌های محکم و رویاهایی باشه که یکی‌یکی به حقیقت تبدیل می‌شن.",
    themeColor: "#1F4037",
    accentColor: "#E6C482",
    badgeText: "یلدای ۱۴۰۵ • وُنار",
  },
  {
    title: "فردا از راه می‌رسه",
    subtitle: "نزدیکِ طلوع",
    message:
      "اگه امشب طولانیه، بدون که طلوع نزدیکه؛ امیدوارم روزهای پیش روت روشن‌تر از تمام روزهایی باشن که پشت سر گذاشتی.",
    themeColor: "#3A1F2B",
    accentColor: "#D9B36C",
    badgeText: "یلدای ۱۴۰۵ • وُنار",
  },
  {
    title: "هندونه به شرط لبخند!",
    subtitle: "شوخی یلدایی",
    message:
      "امیدوارم هندونه‌ات قرمز، انارت شیرین، فال حافظت عالی و جیبت هم بعد از این همه آجیل‌خوردن همچنان پرپول باشه!",
    themeColor: "#244736",
    accentColor: "#F2CC8B",
    badgeText: "یلدای ۱۴۰۵ • وُنار",
  },
  {
    title: "امشب غصه‌ها تعطیلن!",
    subtitle: "شادی بی‌پایان",
    message:
      "امشب فقط بخند، هندونه بخور، فال بگیر و نگران فردا نباش؛ بالاخره یه شب در سال هم باید حسابی خوش بگذرونیم!",
    themeColor: "#6B2335",
    accentColor: "#F5D293",
    badgeText: "یلدای ۱۴۰۵ • وُنار",
  },
];

async function main() {
  let created = 0;
  let updated = 0;

  for (const card of NEW_CARDS) {
    const existing = await prisma.greetingCard.findFirst({
      where: { title: card.title },
    });

    if (existing) {
      await prisma.greetingCard.update({
        where: { id: existing.id },
        data: {
          subtitle: card.subtitle,
          message: card.message,
          themeColor: card.themeColor,
          accentColor: card.accentColor,
          badgeText: card.badgeText,
          isActive: true,
        },
      });
      updated++;
    } else {
      await prisma.greetingCard.create({
        data: { ...card, isActive: true },
      });
      created++;
    }
  }

  console.log(`✅ Cards imported: ${created} created, ${updated} updated.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
