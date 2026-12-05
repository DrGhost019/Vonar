import bcrypt from "bcryptjs";
import { PrismaClient, AdminRole } from "@prisma/client";

const prisma = new PrismaClient();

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

  console.log(`حساب مدیر ارشد با نام کاربری "${username}" با موفقیت ثبت/به‌روزرسانی شد.`);
}

main()
  .catch((err) => {
    console.error("خطا در ثبت حساب ادمین:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
