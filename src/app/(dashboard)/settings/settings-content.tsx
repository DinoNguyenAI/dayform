import { connection } from "next/server";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/user";
import { SettingsForm } from "./settings-form";

export async function SettingsContent() {
  await connection();

  const user = await getCurrentUser();
  if (!user) redirect("/login");

  // Đảm bảo có profile (phòng trường hợp user cũ chưa đồng bộ)
  const profile =
    user.profile ??
    (await prisma.profile.upsert({
      where: { userId: user.id },
      update: {},
      create: { userId: user.id },
    }));

  return (
    <SettingsForm
      initial={{
        fullName: profile.fullName || "",
        timezone: profile.timezone,
        weekStart: profile.weekStart,
      }}
    />
  );
}