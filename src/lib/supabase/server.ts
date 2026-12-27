import "server-only";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { getSupabaseEnv } from "./env";

export async function createClient() {
  const env = getSupabaseEnv();
  if (!env) {
    return null;
  }

  const cookieStore = await cookies();

  return createServerClient(env.url, env.key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, {
              ...options,
              path: "/",
              sameSite: "lax",
              maxAge: options?.maxAge ?? 60 * 60 * 24 * 365,
            })
          );
        } catch {
          // Called from a Server Component — proxy.ts refreshes session cookies.
        }
      },
    },
  });
}

export async function requireUser() {
  await io();
  const supabase = await createClient();
  if (!supabase) {
    return { supabase: null, user: null, configured: false as const };
  }
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return { supabase, user, configured: true as const };
}
