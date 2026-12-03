import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { corsHeaders, jsonResponse, requireCallerProfile } from "../_shared/auth.ts";

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");

interface WeeklySummaryRequest {
  totalSpent: number;
  totalBudget: number;
  percentUsed: number;
  savingsRate: number;
  currencySymbol: string;
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const auth = await requireCallerProfile(req);
    if ("error" in auth) return auth.error;
    const { authEmail, name } = auth.profile;
    if (!authEmail) {
      return jsonResponse({ error: "A verified email address is required" }, 403);
    }

    const body = await req.json().catch(() => null) as WeeklySummaryRequest | null;
    if (
      !body ||
      typeof body.totalSpent !== "number" || !Number.isFinite(body.totalSpent) ||
      typeof body.totalBudget !== "number" || !Number.isFinite(body.totalBudget) ||
      typeof body.percentUsed !== "number" || !Number.isFinite(body.percentUsed) ||
      typeof body.savingsRate !== "number" || !Number.isFinite(body.savingsRate) ||
      typeof body.currencySymbol !== "string" || body.currencySymbol.length > 8
    ) {
      return jsonResponse({ error: "Invalid request body" }, 400);
    }

    const { totalSpent, totalBudget, percentUsed, savingsRate, currencySymbol } = body;

    const statusColor = percentUsed >= 90 ? '#ef4444' : percentUsed >= 75 ? '#f59e0b' : '#22c55e';
    const statusText = percentUsed >= 90 ? 'Over Budget!' : percentUsed >= 75 ? 'Getting Close' : 'On Track';
    const siteUrl = Deno.env.get('SITE_URL') || 'https://your-app.lovable.app';


    const htmlContent = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin: 0; padding: 0; background-color: #f3f4f6; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f3f4f6; padding: 40px 20px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 600px; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);">
          <tr>
            <td style="background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%); padding: 40px 30px; text-align: center;">
              <h1 style="color: #ffffff; margin: 0; font-size: 28px; font-weight: 700;">Weekly Summary</h1>
              <p style="color: rgba(255, 255, 255, 0.9); margin: 10px 0 0; font-size: 16px;">Hello ${name || 'there'}!</p>
            </td>
          </tr>
          <tr>
            <td style="padding: 30px 30px 20px;">
              <div style="background-color: ${statusColor}15; border-left: 4px solid ${statusColor}; padding: 16px 20px; border-radius: 8px;">
                <p style="margin: 0; color: ${statusColor}; font-weight: 600; font-size: 18px;">${statusText}</p>
                <p style="margin: 5px 0 0; color: #6b7280; font-size: 14px;">You've used ${percentUsed.toFixed(1)}% of your monthly budget</p>
              </div>
            </td>
          </tr>
          <tr>
            <td style="padding: 10px 30px 30px;">
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td width="50%" style="padding: 10px;">
                    <div style="background-color: #f9fafb; border-radius: 12px; padding: 20px; text-align: center;">
                      <p style="margin: 0; color: #6b7280; font-size: 12px; text-transform: uppercase; letter-spacing: 0.5px;">Total Spent</p>
                      <p style="margin: 8px 0 0; color: #111827; font-size: 24px; font-weight: 700;">${currencySymbol}${totalSpent.toLocaleString()}</p>
                    </div>
                  </td>
                  <td width="50%" style="padding: 10px;">
                    <div style="background-color: #f9fafb; border-radius: 12px; padding: 20px; text-align: center;">
                      <p style="margin: 0; color: #6b7280; font-size: 12px; text-transform: uppercase; letter-spacing: 0.5px;">Total Budget</p>
                      <p style="margin: 8px 0 0; color: #111827; font-size: 24px; font-weight: 700;">${currencySymbol}${totalBudget.toLocaleString()}</p>
                    </div>
                  </td>
                </tr>
                <tr>
                  <td colspan="2" style="padding: 10px;">
                    <div style="background-color: #f0fdf4; border-radius: 12px; padding: 20px; text-align: center;">
                      <p style="margin: 0; color: #6b7280; font-size: 12px; text-transform: uppercase; letter-spacing: 0.5px;">Savings Rate</p>
                      <p style="margin: 8px 0 0; color: #22c55e; font-size: 24px; font-weight: 700;">${savingsRate.toFixed(1)}%</p>
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding: 0 30px 30px; text-align: center;">
              <a href="${siteUrl}" style="display: inline-block; background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%); color: #ffffff; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-weight: 600; font-size: 16px;">View Full Report</a>
            </td>
          </tr>
          <tr>
            <td style="background-color: #f9fafb; padding: 20px 30px; text-align: center; border-top: 1px solid #e5e7eb;">
              <p style="margin: 0; color: #9ca3af; font-size: 12px;">You're receiving this because you enabled weekly email summaries in FinTrack.</p>
              <p style="margin: 10px 0 0; color: #9ca3af; font-size: 12px;">To unsubscribe, update your notification settings in the app.</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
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
        subject: `Your Weekly Budget Summary - ${statusText}`,
        html: htmlContent,
      }),
    });

    const data = await emailResponse.json();
    if (!emailResponse.ok) {
      console.error("Weekly summary email failed:", data);
      return jsonResponse({ error: "Failed to send email" }, 400);
    }
    console.log("Weekly summary email sent successfully");

    return jsonResponse({ success: true });
  } catch (error) {
    console.error("Error in send-weekly-summary function:", error);
    return jsonResponse({ error: "Internal server error" }, 500);
  }

};

serve(handler);
