import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { corsHeaders, jsonResponse, requireCallerProfile } from "../_shared/auth.ts";

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");

interface ReportEmailRequest {
  period: string;
  filename: string;
  pdfBase64: string;
  currencyCode: string;
  summary: { income: number; expenses: number; balance: number };
  transactionCount: number;
}

const MAX_PDF_BYTES = 8 * 1024 * 1024;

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

    const body = await req.json().catch(() => null) as ReportEmailRequest | null;
    if (
      !body ||
      typeof body.period !== "string" || body.period.length === 0 || body.period.length > 120 ||
      typeof body.filename !== "string" || !/^[\w.\- ]{1,120}\.pdf$/.test(body.filename) ||
      typeof body.pdfBase64 !== "string" || body.pdfBase64.length === 0 ||
      body.pdfBase64.length > MAX_PDF_BYTES ||
      typeof body.currencyCode !== "string" || body.currencyCode.length > 8 ||
      !body.summary ||
      typeof body.summary.income !== "number" || !Number.isFinite(body.summary.income) ||
      typeof body.summary.expenses !== "number" || !Number.isFinite(body.summary.expenses) ||
      typeof body.summary.balance !== "number" || !Number.isFinite(body.summary.balance) ||
      typeof body.transactionCount !== "number" || !Number.isFinite(body.transactionCount)
    ) {
      return jsonResponse({ error: "Invalid request body" }, 400);
    }

    const { period, filename, pdfBase64, currencyCode, summary, transactionCount } = body;
    const fmt = (n: number) => `${currencyCode} ${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

    const htmlContent = `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f3f4f6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f3f4f6;padding:40px 20px;">
    <tr><td align="center">
      <table width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background-color:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 6px rgba(0,0,0,0.1);">
        <tr>
          <td style="background:linear-gradient(135deg,#059669 0%,#10b981 100%);padding:36px 30px;text-align:center;">
            <h1 style="color:#ffffff;margin:0;font-size:26px;font-weight:700;">Your FinTrack Report</h1>
            <p style="color:rgba(255,255,255,0.9);margin:8px 0 0;font-size:15px;">${period}</p>
          </td>
        </tr>
        <tr>
          <td style="padding:28px 30px;">
            <p style="margin:0 0 18px;color:#111827;font-size:15px;">Hi ${name || "there"}, your branded PDF report is attached.</p>
            <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
              <tr>
                <td style="padding:12px 14px;background:#f9fafb;border-radius:10px;">
                  <p style="margin:0;color:#6b7280;font-size:12px;text-transform:uppercase;letter-spacing:.5px;">Total Income</p>
                  <p style="margin:6px 0 0;color:#059669;font-size:20px;font-weight:700;">${fmt(summary.income)}</p>
                </td>
              </tr>
              <tr><td style="height:10px;"></td></tr>
              <tr>
                <td style="padding:12px 14px;background:#f9fafb;border-radius:10px;">
                  <p style="margin:0;color:#6b7280;font-size:12px;text-transform:uppercase;letter-spacing:.5px;">Total Expenses</p>
                  <p style="margin:6px 0 0;color:#dc2626;font-size:20px;font-weight:700;">${fmt(summary.expenses)}</p>
                </td>
              </tr>
              <tr><td style="height:10px;"></td></tr>
              <tr>
                <td style="padding:12px 14px;background:#f9fafb;border-radius:10px;">
                  <p style="margin:0;color:#6b7280;font-size:12px;text-transform:uppercase;letter-spacing:.5px;">Net Balance</p>
                  <p style="margin:6px 0 0;color:#111827;font-size:20px;font-weight:700;">${fmt(summary.balance)}</p>
                </td>
              </tr>
            </table>
            <p style="margin:18px 0 0;color:#6b7280;font-size:13px;">${transactionCount} transaction${transactionCount === 1 ? "" : "s"} included.</p>
          </td>
        </tr>
        <tr>
          <td style="background-color:#f9fafb;padding:20px 30px;text-align:center;border-top:1px solid #e5e7eb;">
            <p style="margin:0;color:#9ca3af;font-size:12px;">You requested this report from FinTrack.</p>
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
        subject: `Your FinTrack report — ${period}`,
        html: htmlContent,
        attachments: [{ filename, content: pdfBase64 }],
      }),
    });

    const data = await emailResponse.json();
    if (!emailResponse.ok) {
      console.error("Report email failed:", data);
      return jsonResponse({ error: "Failed to send email" }, 400);
    }

    return jsonResponse({ success: true });
  } catch (error) {
    console.error("Error in send-report-email function:", error);
    return jsonResponse({ error: "Internal server error" }, 500);
  }
};

serve(handler);
