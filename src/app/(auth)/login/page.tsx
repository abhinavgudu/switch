"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Loader2, Eye, EyeOff, Mail, Lock, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { loginSchema } from "@/lib/validations";
import { createClient } from "@/lib/supabase/client";
import type { z } from "zod";

type LoginValues = z.infer<typeof loginSchema>;

const SUPA_ERROR_MAP: Record<string, string> = {
  "Invalid login credentials": "ईमेल या पासवर्ड गलत है। कृपया पुनः प्रयास करें।",
  "Email not confirmed": "ईमेल वेरिफाई नहीं हुआ है। कृपया अपना ईमेल चेक करें।",
  "Too many requests": "बहुत कोशिशें हुईं। कृपया कुछ देर बाद प्रयास करें।",
};

function friendlyError(message: string): string {
  return SUPA_ERROR_MAP[message] || message;
}

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [loading, setLoading] = React.useState(false);
  const [showPassword, setShowPassword] = React.useState(false);
  const [rememberMe, setRememberMe] = React.useState(true);
  const [checkedSession, setCheckedSession] = React.useState(false);
  const [isAuthenticated, setIsAuthenticated] = React.useState(false);

  const urlError = searchParams.get("error");
  const urlMessage = searchParams.get("message");

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
  });

  // Check if already authenticated on mount
  React.useEffect(() => {
    const checkSession = async () => {
      try {
        const supabase = createClient();
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (session) {
          setIsAuthenticated(true);
        }
      } catch {
        // session check failed, treat as not authenticated
      } finally {
        setCheckedSession(true);
      }
    };
    checkSession();
  }, []);

  React.useEffect(() => {
    if (isAuthenticated) {
      router.replace("/dashboard");
    }
  }, [isAuthenticated, router]);

  const showErrorToast = () => {
    if (urlError) {
      toast.error(friendlyError(urlError));
    } else if (urlMessage) {
      toast.error(decodeURIComponent(urlMessage));
    }
  };

  React.useEffect(() => {
    if (checkedSession && (urlError || urlMessage)) {
      showErrorToast();
    }
  }, [checkedSession, urlError, urlMessage]);

  const onSubmit = async (values: LoginValues) => {
    setLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: values.email,
        password: values.password,
        options: {
          // rememberMe is handled by Supabase client persistSession: true
        },
      });

      if (error) {
        toast.error(friendlyError(error.message));
        return;
      }

      toast.success("Welcome back!");
      const params = new URLSearchParams(window.location.search);
      const next = params.get("next");
      const safeNext =
        next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
      router.replace(safeNext);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  };

  if (!checkedSession) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg)]">
        <div className="flex h-8 w-8 items-center justify-center rounded-full border-[var(--border)] bg-[var(--surface)] p-1">
          <Loader2 className="h-4 w-4 animate-spin text-indigo-400" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--bg)] px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-6">
        <div className="text-center">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-400 mx-auto mb-4">
            <Mail className="h-5 w-5" />
          </div>
          <h2 className="text-2xl font-bold text-[var(--fg)]">Welcome back</h2>
          <p className="mt-2 text-sm text-[var(--fg-muted)]">
            Sign in to continue your preparation journey
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div className="space-y-1.5">
            <Label htmlFor="email">Email address</Label>
            <div className="relative">
              <Mail className="absolute left-3 top-3 h-4 w-4 text-[var(--fg-muted)]" />
              <Input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="you@domain.com"
                className="pl-10"
                {...register("email")}
              />
            </div>
            {errors.email && (
              <p className="text-xs text-rose-400 flex items-center gap-1">
                <AlertCircle className="h-3 w-3" /> {errors.email.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="password">Password</Label>
              <Link
                href="/forgot-password"
                className="text-xs text-indigo-400 hover:text-indigo-300"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <Lock className="absolute left-3 top-3 h-4 w-4 text-[var(--fg-muted)]" />
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete={rememberMe ? "current-password" : "new-password"}
                placeholder="••••••••"
                className="pl-10 pr-10"
                {...register("password")}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-3 text-[var(--fg-muted)] hover:text-[var(--fg)]"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {errors.password && (
              <p className="text-xs text-rose-400 flex items-center gap-1">
                <AlertCircle className="h-3 w-3" /> {errors.password.message}
              </p>
            )}
          </div>

          <div className="flex items-center space-x-3">
            <Checkbox
              id="rememberMe"
              checked={rememberMe}
              onCheckedChange={(checked) => setRememberMe(checked === true)}
              className="text-indigo-500"
            />
            <Label htmlFor="rememberMe" className="text-sm text-[var(--fg-muted)] cursor-pointer select-none">
              Remember me
            </Label>
          </div>

          <Button type="submit" className="w-full" disabled={loading}>
            {loading && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
            {loading ? "Signing in..." : "Sign in"}
          </Button>
        </form>

        <p className="mt-6 text-center text-xs text-[var(--fg-muted)]">
          Don&apos;t have an account?{" "}
          <Link href="/signup" className="font-medium text-indigo-400 hover:text-indigo-300">
            Create account
          </Link>
        </p>
      </div>
    </div>
  );
}
