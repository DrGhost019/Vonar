import { prisma } from "./prisma";

export async function getContestSettingsMap(): Promise<Record<string, string>> {
  const rows = await prisma.contestSetting.findMany();
  const map: Record<string, string> = {};
  for (const r of rows) {
    map[r.key] = r.value;
  }
  return map;
}
