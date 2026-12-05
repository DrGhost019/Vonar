import fs from "fs";
import path from "path";
import { PrismaClient, PoemCategory } from "@prisma/client";

const prisma = new PrismaClient();

interface PoemEntry {
  ghazalNumber: number;
  title: string;
  poet: string;
  couplets: [string, string][];
  content: string;
}

interface InterpretationEntry {
  ghazalNumber: number;
  interpretation: string;
}

async function main() {
  const dataDir = path.join(process.cwd(), "prisma", "data");
  const poemPath = path.join(dataDir, "poem.json");
  const interpPath = path.join(dataDir, "interpretation.json");

  if (!fs.existsSync(poemPath) || !fs.existsSync(interpPath)) {
    throw new Error(
      "فایل‌های prisma/data/poem.json یا prisma/data/interpretation.json پیدا نشدند."
    );
  }

  const poems: PoemEntry[] = JSON.parse(fs.readFileSync(poemPath, "utf-8"));
  const interpretations: InterpretationEntry[] = JSON.parse(
    fs.readFileSync(interpPath, "utf-8")
  );

  const interpMap = new Map<number, string>();
  for (const item of interpretations) {
    interpMap.set(item.ghazalNumber, item.interpretation.trim());
  }

  const records = poems.map((poem) => {
    const interpretation = interpMap.get(poem.ghazalNumber);
    if (!interpretation) {
      throw new Error(`تفسیر غزل شماره ${poem.ghazalNumber} پیدا نشد!`);
    }

    // ذخیره غزل به صورت استاندارد: هر بیت با دو خط خالی (\n\n) و دو مصرع با یک خط (\n)
    const formattedContent =
      poem.couplets && poem.couplets.length > 0
        ? poem.couplets.map(([m1, m2]) => `${m1.trim()}\n${m2.trim()}`).join("\n\n")
        : poem.content.trim();

    return {
      ghazalNumber: poem.ghazalNumber,
      title: poem.title.trim(),
      poet: poem.poet?.trim() || "حافظ شیرازی",
      category: PoemCategory.HAFEZ_FORTUNE,
      content: formattedContent,
      interpretation,
      isActive: true,
    };
  });

  console.log(`تعداد غزلیات تطبیق‌داده‌شده: ${records.length}`);

  await prisma.$transaction(async (tx) => {
    const deleted = await tx.poem.deleteMany({
      where: { category: PoemCategory.HAFEZ_FORTUNE },
    });
    console.log(`رکوردهای قبلی فال حافظ پاک شدند: ${deleted.count}`);

    const inserted = await tx.poem.createMany({
      data: records,
    });
    console.log(`با موفقیت ${inserted.count} غزل حافظ + تفسیر در دیتابیس ذخیره شد!`);
  });
}

main()
  .catch((err) => {
    console.error("خطا در وارد کردن غزلیات حافظ:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
