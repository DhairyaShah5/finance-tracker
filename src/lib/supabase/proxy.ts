import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "@/lib/database.types";

/**
 * Refreshes the Supabase auth session on every request so the owner's cookies
 * stay fresh. This does not gate access by itself: the app is private and the
 * auth wall is enforced server-side (getContext returns null without a session,
 * and the app layout redirects unauthenticated visitors to /welcome).
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  // Next.js prefetches many routes at once (on hover, in the viewport). Refreshing
  // the Supabase session on a prefetch is unsafe: a prefetch is fire-and-forget, so
  // the rotated refresh-token cookie it would set may never be saved by the browser,
  // which then silently invalidates the real session and logs the owner out. Only
  // refresh on genuine navigations.
  const isPrefetch =
    request.headers.get("next-router-prefetch") === "1" ||
    request.headers.get("purpose") === "prefetch";
  if (isPrefetch) return response;

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  // Touch the session so the owner's auth cookies get refreshed on the response.
  // The proxy runs on EVERY request, so a transient Supabase or network error here
  // must never throw: an unhandled error fails the whole page load ("this page
  // couldn't load") instead of just skipping one refresh. Swallow it and move on;
  // the next request refreshes.
  try {
    await supabase.auth.getUser();
  } catch {
    // Keep the existing cookies and let the next request try again.
  }

  return response;
}
