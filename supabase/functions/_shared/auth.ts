import { createClient } from "https://esm.sh/@supabase/supabase-js@2.89.0";

export const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-cron-secret",
};

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...corsHeaders },
  });
}

export interface CallerProfile {
  userId: string;
  email: string;
  authEmail: string | null;
  name: string | null;
  currencyCode: string | null;
}

export function getConfirmedAuthEmail(
  user: { email?: string | null; email_confirmed_at?: string | null } | null | undefined,
): string | null {
  const email = user?.email?.trim();
  return email && user?.email_confirmed_at ? email : null;
}

/**
 * Verifies the caller's JWT and returns their own profile.
 * The recipient email is ALWAYS derived server-side — never from the request body.
 */
export async function requireCallerProfile(
  req: Request,
): Promise<{ profile: CallerProfile } | { error: Response }> {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return { error: jsonResponse({ error: "Unauthorized" }, 401) };
  }

  const token = authHeader.replace("Bearer ", "");
  const authClient = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!,
  );

  const { data: claimsData, error: claimsError } = await authClient.auth.getClaims(token);
  const userId = claimsData?.claims?.sub as string | undefined;
  if (claimsError || !userId) {
    return { error: jsonResponse({ error: "Unauthorized" }, 401) };
  }

  const { data: authUserData, error: authUserError } = await authClient.auth.getUser(token);
  if (authUserError || authUserData.user?.id !== userId) {
    return { error: jsonResponse({ error: "Unauthorized" }, 401) };
  }
  const authEmail = getConfirmedAuthEmail(authUserData.user);

  const admin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  const { data: profile, error: profileError } = await admin
    .from("profiles")
    .select("user_id, name, email, currency_code")
    .eq("user_id", userId)
    .maybeSingle();

  if (profileError || !profile?.email) {
    console.error("Profile lookup failed for authenticated caller");
    return { error: jsonResponse({ error: "Recipient address unavailable" }, 400) };
  }

  return {
    profile: {
      userId,
      email: profile.email as string,
      authEmail,
      name: (profile.name as string | null) ?? null,
      currencyCode: (profile.currency_code as string | null) ?? null,
    },
  };
}

/**
 * Guards internal/cron-only endpoints with a shared secret header.
 */
export function requireCronSecret(req: Request): Response | null {
  const expected = Deno.env.get("CRON_SECRET");
  if (!expected) {
    console.error("CRON_SECRET is not configured");
    return jsonResponse({ error: "Not available" }, 503);
  }
  const provided = req.headers.get("x-cron-secret") ?? "";
  if (provided !== expected) {
    return jsonResponse({ error: "Unauthorized" }, 401);
  }
  return null;
}
