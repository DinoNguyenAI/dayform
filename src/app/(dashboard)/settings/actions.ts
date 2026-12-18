    "use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/user";

// Danh sách timezone IANA thường dùng — có thể mở rộng sau
const ALLOWED_TIMEZONES = [
  "Asia/Ho_Chi_Minh",
  "Asia/Bangkok",
  "Asia/Singapore",
  "Asia/Tokyo",
  "Asia/Seoul",
  "Asia/Shanghai",
  "Asia/Kolkata",
  "Europe/London",
  "Europe/Paris",
  "Europe/Berlin",
  "America/New_York",
  "America/Chicago",
  "America/Los_Angeles",
  "Australia/Sydney",
  "UTC",
] as const;

const updateProfileSchema = z.object({
  fullName: z.string().trim().max(100).optional(),
  timezone: z.enum(ALLOWED_TIMEZONES),
  weekStart: z.coerce.number().int().min(0).max(1),
});

export async function updateProfile(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) return { error: "Unauthorized" };

  const parsed = updateProfileSchema.safeParse({
    fullName: formData.get("fullName") ?? "",
    timezone: formData.get("timezone"),
    weekStart: formData.get("weekStart"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  await prisma.profile.upsert({
    where: { userId: user.id },
    update: {
      fullName: parsed.data.fullName || null,
      timezone: parsed.data.timezone,
      weekStart: parsed.data.weekStart,
    },
    create: {
      userId: user.id,
      fullName: parsed.data.fullName || null,
      timezone: parsed.data.timezone,
      weekStart: parsed.data.weekStart,
    },
  });

  revalidatePath("/settings");
  revalidatePath("/");
  return { success: true };
}