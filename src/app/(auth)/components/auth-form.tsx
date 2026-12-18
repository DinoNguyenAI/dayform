"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { useFormStatus } from "react-dom";
import { login, signup } from "../actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, ArrowRight } from "lucide-react";

// Nút Submit có hiệu ứng Loading
function SubmitButton({ isLogin }: { isLogin: boolean }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" className="w-full" disabled={pending}>
      {pending ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <>
          {isLogin ? "Sign In" : "Create Account"}
          <ArrowRight className="h-4 w-4 ml-2" />
        </>
      )}
    </Button>
  );
}

export function AuthForm() {
  const [isLogin, setIsLogin] = useState(true);
  const searchParams = useSearchParams();
  const message = searchParams.get("message");

  return (
    <div className="flex flex-col gap-6">
      {/* Hiển thị thông báo lỗi hoặc thành công từ Server Action */}
      {message && (
        <div className="p-3 text-sm text-center rounded-lg bg-primary/10 text-primary border border-primary/20">
          {message}
        </div>
      )}

      <form action={isLogin ? login : signup} className="flex flex-col gap-4">
        <div className="space-y-2">
          <Label htmlFor="email">Email address</Label>
          <Input
            id="email"
            name="email"
            type="email"
            placeholder="you@example.com"
            required
            className="bg-background"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            name="password"
            type="password"
            placeholder="••••••••"
            required
            className="bg-background"
          />
        </div>

        <SubmitButton isLogin={isLogin} />
      </form>

      <div className="text-center text-sm text-muted-foreground mt-2">
        {isLogin ? "New to DAYFORM?" : "Already have an account?"}{" "}
        <button
          type="button"
          onClick={() => setIsLogin(!isLogin)}
          className="font-medium text-primary hover:underline transition-all"
        >
          {isLogin ? "Create an account" : "Sign in instead"}
        </button>
      </div>
    </div>
  );
}