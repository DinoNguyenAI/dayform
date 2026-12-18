import { Suspense } from "react";
import { connection } from "next/server"; // Thêm import này
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { getCurrentUser } from "@/lib/user";
import { redirect } from "next/navigation";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <SidebarProvider>
      <AppSidebar />
      <main className="flex w-full flex-1 flex-col overflow-hidden bg-background">
        <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="mr-2 h-4" />
          <div className="flex flex-1 items-center justify-between">
            <h1 className="text-sm font-medium text-muted-foreground">
              Dashboard
            </h1>
            
            <Suspense fallback={<div className="h-8 w-24 bg-muted animate-pulse rounded-md" />}>
              <UserProfile />
            </Suspense>
            
          </div>
        </header>
        <div className="flex-1 overflow-auto p-4 md:p-6">
          {children}
        </div>
      </main>
    </SidebarProvider>
  );
}

// Component riêng xử lý logic lấy User
async function UserProfile() {
  await connection(); // Thêm dòng này để báo Next.js đây là dữ liệu động

  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const initial = user.profile?.fullName?.charAt(0).toUpperCase() || "U";

  return (
    <div className="flex items-center gap-3">
      <span className="text-sm font-medium text-foreground">
        {user.profile?.fullName || user.email}
      </span>
      <Avatar className="h-8 w-8 border border-border">
        <AvatarFallback className="bg-primary/10 text-primary text-xs font-bold">
          {initial}
        </AvatarFallback>
      </Avatar>
    </div>
  );
}