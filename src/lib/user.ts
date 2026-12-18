
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";

export async function getCurrentUser() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();

  if (error || !user) {
    return null;
  }

  // Đồng bộ Supabase User sang Prisma User (Upsert = Tạo nếu chưa có, Bỏ qua nếu có rồi)
  const dbUser = await prisma.user.upsert({
    where: { id: user.id }, // Dùng chung ID của Supabase
    update: {}, // Nếu có rồi thì không làm gì cả
    create: {
      id: user.id,
      email: user.email!,
      profile: {
        create: {
          // Lấy tên từ email (ví dụ: dino@gmail.com -> Dino)
          fullName: user.email?.split('@')[0] || "User",
        },
      },
    },
    include: {
      profile: true,
    },
  });

  return dbUser;
}