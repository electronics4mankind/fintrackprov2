import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { corsHeaders, jsonResponse, requireCallerProfile } from "../_shared/auth.ts";

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");

interface BudgetAlertRequest {
  category: string;
  spent: number;
  limit: number;
  percentage: number;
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
      return jsonResponse({ error: "A confirmed account email is required" }, 403);
    }

    const body = await req.json().catch(() => null) as BudgetAlertRequest | null;
    if (
      !body ||
      typeof body.category !== "string" || body.category.length === 0 || body.category.length > 100 ||
      typeof body.spent !== "number" || !Number.isFinite(body.spent) ||
      typeof body.limit !== "number" || !Number.isFinite(body.limit) ||
      typeof body.percentage !== "number" || !Number.isFinite(body.percentage) ||
      typeof body.currencySymbol !== "string" || body.currencySymbol.length > 8
    ) {
      return jsonResponse({ error: "Invalid request body" }, 400);
    }

    const { category, spent, limit, percentage, currencySymbol } = body;

    const overBy = spent - limit;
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
            <td style="background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%); padding: 40px 30px; text-align: center;">
              <h1 style="color: #ffffff; margin: 0; font-size: 28px; font-weight: 700;">🚨 Budget Exceeded!</h1>
              <p style="color: rgba(255, 255, 255, 0.9); margin: 10px 0 0; font-size: 16px;">Hey ${name || 'there'}, your ${category} budget needs attention</p>
            </td>
          </tr>
          <tr>
            <td style="padding: 30px;">
              <div style="background-color: #fef2f2; border-left: 4px solid #ef4444; padding: 16px 20px; border-radius: 8px; margin-bottom: 20px;">
                <p style="margin: 0; color: #dc2626; font-weight: 600; font-size: 18px;">${category} - ${percentage.toFixed(0)}% Used</p>
                <p style="margin: 5px 0 0; color: #6b7280; font-size: 14px;">You've exceeded your budget by ${currencySymbol}${overBy.toLocaleString()}</p>
              </div>
              
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td width="50%" style="padding: 10px;">
                    <div style="background-color: #f9fafb; border-radius: 12px; padding: 20px; text-align: center;">
                      <p style="margin: 0; color: #6b7280; font-size: 12px; text-transform: uppercase; letter-spacing: 0.5px;">Spent</p>
                      <p style="margin: 8px 0 0; color: #ef4444; font-size: 24px; font-weight: 700;">${currencySymbol}${spent.toLocaleString()}</p>
                    </div>
                  </td>
                  <td width="50%" style="padding: 10px;">
                    <div style="background-color: #f9fafb; border-radius: 12px; padding: 20px; text-align: center;">
                      <p style="margin: 0; color: #6b7280; font-size: 12px; text-transform: uppercase; letter-spacing: 0.5px;">Budget Limit</p>
                      <p style="margin: 8px 0 0; color: #111827; font-size: 24px; font-weight: 700;">${currencySymbol}${limit.toLocaleString()}</p>
                    </div>
                  </td>
                </tr>
              </table>
              
              <div style="margin-top: 20px; padding: 16px; background-color: #fffbeb; border-radius: 8px;">
                <p style="margin: 0; color: #92400e; font-size: 14px;">
                  💡 <strong>Tip:</strong> Consider reviewing your ${category} expenses or adjusting your budget for this category.
                </p>
              </div>
            </td>
          </tr>
          <tr>
            <td style="padding: 0 30px 30px; text-align: center;">
              <a href="${siteUrl}/budgets" style="display: inline-block; background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%); color: #ffffff; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-weight: 600; font-size: 16px;">View Budgets</a>
            </td>
          </tr>
          <tr>
            <td style="background-color: #f9fafb; padding: 20px 30px; text-align: center; border-top: 1px solid #e5e7eb;">
              <p style="margin: 0; color: #9ca3af; font-size: 12px;">You're receiving this because you enabled budget alert emails in FinTrack.</p>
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
        subject: `🚨 Budget Alert: ${category} Exceeded!`,
        html: htmlContent,
      }),
    });

    const data = await emailResponse.json();
    if (!emailResponse.ok) {
      console.error("Budget alert email failed:", data);
      return jsonResponse({ error: "Failed to send email" }, 400);
    }
    console.log("Budget alert email sent successfully");

    return jsonResponse({ success: true });
  } catch (error) {
    console.error("Error in send-budget-alert function:", error);
    return jsonResponse({ error: "Internal server error" }, 500);
  }

};

serve(handler);
