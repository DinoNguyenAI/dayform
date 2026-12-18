import { Suspense } from "react";
import { AuthForm } from "../components/auth-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Target } from "lucide-react";

export default function LoginPage() {
  return (
    <div className="flex-1 flex items-center justify-center p-6 md:p-12 min-h-screen bg-background">
      <div className="w-full max-w-md">
        
        {/* Logo & Branding */}
        <div className="flex flex-col items-center mb-8 text-center">
          <div className="flex items-center justify-center size-12 rounded-xl bg-primary text-primary-foreground mb-4 shadow-sm">
            <Target className="size-6" />
          </div>
          <h1 className="text-3xl font-heading tracking-tight text-foreground">
            Welcome to DAYFORM
          </h1>
          <p className="text-muted-foreground text-sm mt-2">
            Design Your Days. Shape Your Life.
          </p>
        </div>

        {/* Form Card */}
        <Card className="shadow-sm border-border">
          <CardHeader className="space-y-1 pb-4">
            <CardTitle className="text-xl font-heading text-center">
              Sign in to your OS
            </CardTitle>
            <CardDescription className="text-center">
              Enter your email and password to access your dashboard.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {/* Next.js 16 yêu cầu bọc useSearchParams trong Suspense */}
            <Suspense fallback={<div className="h-48 flex items-center justify-center text-muted-foreground">Loading...</div>}>
              <AuthForm />
            </Suspense>
          </CardContent>
        </Card>

      </div>
    </div>
  );
}