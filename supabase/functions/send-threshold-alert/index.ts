import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.89.0";
import { corsHeaders, jsonResponse, requireCallerProfile } from "../_shared/auth.ts";

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");

type AlertKind = "spending_limit" | "emergency_fund";

interface ThresholdAlertRequest {
  kind: AlertKind;
  current: number;
  threshold: number;
  currencySymbol: string;
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const auth = await requireCallerProfile(req);
    if ("error" in auth) return auth.error;
    const { authEmail, name, userId } = auth.profile;
    if (!authEmail) {
      return jsonResponse({ error: "A confirmed account email is required" }, 403);
    }

    const body = await req.json().catch(() => null) as ThresholdAlertRequest | null;
    if (
      !body ||
      (body.kind !== "spending_limit" && body.kind !== "emergency_fund") ||
      typeof body.current !== "number" || !Number.isFinite(body.current) ||
      typeof body.threshold !== "number" || !Number.isFinite(body.threshold) ||
      typeof body.currencySymbol !== "string" || body.currencySymbol.length > 8
    ) {
      return jsonResponse({ error: "Invalid request body" }, 400);
    }

    const { kind, current, threshold, currencySymbol } = body;

    // The opt-in toggle is enforced server-side too.
    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    const { data: prefs } = await admin
      .from("profiles")
      .select("email_spending_limit_alerts, email_emergency_fund_alerts")
      .eq("user_id", userId)
      .maybeSingle();

    const enabled = kind === "spending_limit"
      ? prefs?.email_spending_limit_alerts
      : prefs?.email_emergency_fund_alerts;

    if (!enabled) {
      return jsonResponse({ skipped: "alert_disabled" });
    }

    const money = (n: number) =>
      `${currencySymbol}${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

    const isSpending = kind === "spending_limit";
    const accent = isSpending ? "#dc2626" : "#d97706";
    const title = isSpending ? "Spending limit crossed" : "Emergency fund is low";
    const lead = isSpending
      ? `You've spent ${money(current)} this month, above your limit of ${money(threshold)}.`
      : `Your emergency fund is down to ${money(current)}, below your ${money(threshold)} threshold.`;
    const tip = isSpending
      ? "Review this month's expenses and pause non-essential spending to get back on track."
      : "Consider topping the fund back up so it stays ready for unplanned expenses.";

    const htmlContent = `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f3f4f6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f3f4f6;padding:40px 20px;">
    <tr><td align="center">
      <table width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background-color:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 6px rgba(0,0,0,0.1);">
        <tr>
          <td style="background:${accent};padding:36px 30px;text-align:center;">
            <h1 style="color:#ffffff;margin:0;font-size:26px;font-weight:700;">${title}</h1>
            <p style="color:rgba(255,255,255,0.9);margin:8px 0 0;font-size:15px;">Hi ${name || "there"}, here's a heads-up from FinTrack</p>
          </td>
        </tr>
        <tr>
          <td style="padding:28px 30px;">
            <p style="margin:0 0 18px;color:#111827;font-size:15px;">${lead}</p>
            <table width="100%" cellpadding="0" cellspacing="0">
              <tr>
                <td width="50%" style="padding:8px;">
                  <div style="background:#f9fafb;border-radius:12px;padding:18px;text-align:center;">
                    <p style="margin:0;color:#6b7280;font-size:12px;text-transform:uppercase;letter-spacing:.5px;">${isSpending ? "Spent" : "Balance"}</p>
                    <p style="margin:8px 0 0;color:${accent};font-size:22px;font-weight:700;">${money(current)}</p>
                  </div>
                </td>
                <td width="50%" style="padding:8px;">
                  <div style="background:#f9fafb;border-radius:12px;padding:18px;text-align:center;">
                    <p style="margin:0;color:#6b7280;font-size:12px;text-transform:uppercase;letter-spacing:.5px;">${isSpending ? "Limit" : "Threshold"}</p>
                    <p style="margin:8px 0 0;color:#111827;font-size:22px;font-weight:700;">${money(threshold)}</p>
                  </div>
                </td>
              </tr>
            </table>
            <div style="margin-top:18px;padding:16px;background:#fffbeb;border-radius:8px;">
              <p style="margin:0;color:#92400e;font-size:14px;">Tip: ${tip}</p>
            </div>
          </td>
        </tr>
        <tr>
          <td style="background-color:#f9fafb;padding:20px 30px;text-align:center;border-top:1px solid #e5e7eb;">
            <p style="margin:0;color:#9ca3af;font-size:12px;">You enabled this alert in FinTrack. Turn it off any time in Settings.</p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

    const emailResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${RESEND_API_KEY}`,
      },
      body: JSON.stringify({
        from: "FinTrack <onboarding@resend.dev>",
        to: [authEmail],
        subject: isSpending ? "⚠️ Spending limit crossed" : "⚠️ Emergency fund running low",
        html: htmlContent,
      }),
    });

    const data = await emailResponse.json();
    if (!emailResponse.ok) {
      console.error("Threshold alert email failed:", data);
      return jsonResponse({ error: "Failed to send email" }, 400);
    }

    return jsonResponse({ success: true });
  } catch (error) {
    console.error("Error in send-threshold-alert function:", error);
    return jsonResponse({ error: "Internal server error" }, 500);
  }
};

serve(handler);
