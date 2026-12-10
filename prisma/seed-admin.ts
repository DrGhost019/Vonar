import bcrypt from "bcryptjs";
import { PrismaClient, AdminRole } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const username = process.env.ADMIN_USERNAME?.trim();
  const password = process.env.ADMIN_PASSWORD;
  const fullName = process.env.ADMIN_FULL_NAME?.trim() || "مدیر ارشد وُنار";

  if (!username || !password || password.length < 12) {
    throw new Error(
      "متغیرهای ADMIN_USERNAME و ADMIN_PASSWORD (حداقل ۱۲ کاراکتر) باید در .env تنظیم شده باشند."
    );
  }

  const passwordHash = await bcrypt.hash(password, 12);
  await prisma.admin.upsert({
    where: { username },
    update: { fullName, passwordHash, role: AdminRole.SUPER_ADMIN, isActive: true },
    create: { username, fullName, passwordHash, role: AdminRole.SUPER_ADMIN, isActive: true },
  });
  console.log(`✅ حساب مدیر ارشد "${username}" با موفقیت ثبت/به‌روزرسانی شد.`);

  for (let i = 1; i <= 5; i++) {
    const jUser = process.env[`ADMIN_JUDGE${i}_USERNAME`]?.trim();
    const jPass = process.env[`ADMIN_JUDGE${i}_PASSWORD`];
    if (!jUser || !jPass) continue;
    if (jPass.length < 12) {
      throw new Error(`رمز ADMIN_JUDGE${i}_PASSWORD باید حداقل ۱۲ کاراکتر باشد.`);
    }
    const jHash = await bcrypt.hash(jPass, 12);
    const jName = process.env[`ADMIN_JUDGE${i}_NAME`]?.trim() || `داور و مدیر وُنار ${i}`;
    await prisma.admin.upsert({
      where: { username: jUser },
      update: { fullName: jName, passwordHash: jHash, role: AdminRole.ADMIN, isActive: true },
      create: { username: jUser, fullName: jName, passwordHash: jHash, role: AdminRole.ADMIN, isActive: true },
    });
    console.log(`✅ حساب داور "${jUser}" ثبت/به‌روزرسانی شد.`);
  }
}

main()
  .catch((err) => {
    console.error("❌ خطا در اجرای seed-admin:", err.message || err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
