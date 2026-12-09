import bcrypt from "bcryptjs";
import { PrismaClient, AdminRole } from "@prisma/client";

const prisma = new PrismaClient();

const JUDGE_ADMINS = [
  {
    username: "vonar_judge_1",
    password: process.env.ADMIN_JUDGE1_PASSWORD || "Vnr#Judge1!1405@Yalda",
    fullName: "داور و مدیر وُنار ۱",
  },
  {
    username: "vonar_judge_2",
    password: process.env.ADMIN_JUDGE2_PASSWORD || "Vnr#Judge2!1405@Shab",
    fullName: "داور و مدیر وُنار ۲",
  },
  {
    username: "vonar_judge_3",
    password: process.env.ADMIN_JUDGE3_PASSWORD || "Vnr#Judge3!1405@Anar",
    fullName: "داور و مدیر وُنار ۳",
  },
  {
    username: "vonar_judge_4",
    password: process.env.ADMIN_JUDGE4_PASSWORD || "Vnr#Judge4!1405@Hafez",
    fullName: "داور و مدیر وُنار ۴",
  },
  {
    username: "vonar_judge_5",
    password: process.env.ADMIN_JUDGE5_PASSWORD || "Vnr#Judge5!1405@Chil",
    fullName: "داور و مدیر وُنار ۵",
  },
];

async function main() {
  const username = process.env.ADMIN_USERNAME || "vonar_boss_019";
  const password = process.env.ADMIN_PASSWORD || "Vnr#Yalda!1405@Admin";
  const fullName = "مدیر ارشد وُنار";

  const passwordHash = await bcrypt.hash(password, 12);

  await prisma.admin.upsert({
    where: { username },
    update: {
      fullName,
      passwordHash,
      role: AdminRole.SUPER_ADMIN,
      isActive: true,
    },
    create: {
      username,
      fullName,
      passwordHash,
      role: AdminRole.SUPER_ADMIN,
      isActive: true,
    },
  });

  console.log(`✅ حساب مدیر ارشد "${username}" ثبت/به‌روزرسانی شد.`);

  for (const admin of JUDGE_ADMINS) {
    const hash = await bcrypt.hash(admin.password, 12);
    await prisma.admin.upsert({
      where: { username: admin.username },
      update: {
        fullName: admin.fullName,
        passwordHash: hash,
        role: AdminRole.ADMIN,
        isActive: true,
      },
      create: {
        username: admin.username,
        fullName: admin.fullName,
        passwordHash: hash,
        role: AdminRole.ADMIN,
        isActive: true,
      },
    });
    console.log(`✅ حساب ادمین/داور "${admin.username}" (${admin.fullName}) ثبت/به‌روزرسانی شد.`);
  }
}

main()
  .catch((err) => {
    console.error("خطا در ثبت حساب ادمین:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });