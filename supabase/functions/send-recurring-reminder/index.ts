import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { corsHeaders, jsonResponse, requireCallerProfile } from "../_shared/auth.ts";

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");

interface RecurringReminderRequest {
  transactions: Array<{
    description: string;
    amount: number;
    dueDate: string;
    category: string;
    type: 'income' | 'expense';
  }>;
  currency: string;
}

const formatCurrency = (amount: number, currency: string): string => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
};

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const auth = await requireCallerProfile(req);
    if ("error" in auth) return auth.error;
    const { email, name } = auth.profile;

    const data = await req.json().catch(() => null) as RecurringReminderRequest | null;
    if (
      !data ||
      !Array.isArray(data.transactions) ||
      typeof data.currency !== "string" || !/^[A-Z]{3}$/.test(data.currency)
    ) {
      return jsonResponse({ error: "Invalid request body" }, 400);
    }
    const { transactions, currency } = data;

    if (transactions.length === 0) {
      return jsonResponse({ success: true, message: "No upcoming transactions" });
    }


    const totalExpenses = transactions
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0);

    const totalIncome = transactions
      .filter(t => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0);

    const transactionRows = transactions
      .map(
        (t) => `
          <tr>
            <td style="padding: 16px; border-bottom: 1px solid #e5e7eb;">
              <table cellpadding="0" cellspacing="0">
                <tr>
                  <td style="width: 40px; height: 40px; border-radius: 10px; background: ${t.type === 'income' ? '#dcfce7' : '#fee2e2'}; text-align: center; vertical-align: middle; font-size: 18px;">
                    ${t.type === 'income' ? '💰' : '💸'}
                  </td>
                  <td style="padding-left: 12px;">
                    <p style="margin: 0; font-weight: 600; color: #111827;">${t.description}</p>
                    <p style="margin: 3px 0 0 0; font-size: 12px; color: #6B7280;">${t.category}</p>
                  </td>
                </tr>
              </table>
            </td>
            <td style="padding: 16px; text-align: center; border-bottom: 1px solid #e5e7eb;">
              <span style="background: #f3f4f6; padding: 6px 12px; border-radius: 20px; font-size: 12px; color: #374151; font-weight: 500;">
                📅 ${t.dueDate}
              </span>
            </td>
            <td style="padding: 16px; text-align: right; border-bottom: 1px solid #e5e7eb;">
              <span style="font-weight: 700; font-size: 16px; color: ${t.type === 'income' ? '#10B981' : '#EF4444'};">
                ${t.type === 'income' ? '+' : '-'}${formatCurrency(t.amount, currency)}
              </span>
            </td>
          </tr>
        `
      )
      .join('');

    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Upcoming Payment Reminder</title>
      </head>
      <body style="margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); min-height: 100vh;">
        <div style="max-width: 650px; margin: 0 auto; padding: 40px 20px;">
          <!-- Header -->
          <div style="text-align: center; margin-bottom: 30px;">
            <h1 style="color: #10B981; font-size: 32px; margin: 0 0 10px 0;">🔔 FinTrack</h1>
            <p style="color: #94a3b8; font-size: 14px; margin: 0;">Payment Reminder</p>
          </div>

          <!-- Main Card -->
          <div style="background: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 10px 40px rgba(0, 0, 0, 0.3);">
            <!-- Header Banner -->
            <div style="background: linear-gradient(135deg, #F59E0B 0%, #D97706 100%); padding: 30px; text-align: center;">
              <h2 style="color: #ffffff; margin: 0 0 5px 0; font-size: 22px;">⏰ Upcoming Payments Alert</h2>
              <p style="color: rgba(255,255,255,0.9); margin: 0; font-size: 15px;">
                Hi ${name}! You have ${transactions.length} payment${transactions.length > 1 ? 's' : ''} due in the next 3 days
              </p>
            </div>

            <!-- Summary -->
            <div style="padding: 25px 30px; background: #fef3c7; border-bottom: 1px solid #fde68a;">
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  ${totalExpenses > 0 ? `
                    <td width="50%" style="text-align: center;">
                      <p style="color: #92400e; font-size: 12px; margin: 0 0 5px 0; text-transform: uppercase;">Bills Due</p>
                      <p style="color: #B91C1C; font-size: 24px; font-weight: bold; margin: 0;">
                        ${formatCurrency(totalExpenses, currency)}
                      </p>
                    </td>
                  ` : ''}
                  ${totalIncome > 0 ? `
                    <td width="50%" style="text-align: center;">
                      <p style="color: #92400e; font-size: 12px; margin: 0 0 5px 0; text-transform: uppercase;">Income Expected</p>
                      <p style="color: #15803d; font-size: 24px; font-weight: bold; margin: 0;">
                        ${formatCurrency(totalIncome, currency)}
                      </p>
                    </td>
                  ` : ''}
                </tr>
              </table>
            </div>

            <!-- Transaction List -->
            <div style="padding: 20px 30px;">
              <table style="width: 100%; border-collapse: collapse;">
                <thead>
                  <tr style="color: #6B7280; font-size: 11px; text-transform: uppercase;">
                    <th style="text-align: left; padding-bottom: 12px;">Description</th>
                    <th style="text-align: center; padding-bottom: 12px;">Due Date</th>
                    <th style="text-align: right; padding-bottom: 12px;">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  ${transactionRows}
                </tbody>
              </table>
            </div>

            <!-- Tips -->
            <div style="padding: 25px 30px; background: #f0f9ff; border-top: 1px solid #e0f2fe;">
              <h4 style="color: #0369a1; margin: 0 0 10px 0; font-size: 14px;">💡 Quick Tips</h4>
              <ul style="margin: 0; padding: 0 0 0 20px; color: #0c4a6e; font-size: 13px;">
                <li style="margin-bottom: 6px;">Set up auto-pay for recurring bills to avoid late fees</li>
                <li style="margin-bottom: 6px;">Keep track of your budget to ensure sufficient funds</li>
                <li>Mark payments as completed in FinTrack after paying</li>
              </ul>
            </div>

            <!-- Footer -->
            <div style="padding: 25px 30px; background: #1e293b; text-align: center;">
              <p style="color: #94a3b8; font-size: 12px; margin: 0 0 10px 0;">
                Stay on top of your finances with FinTrack! 💪
              </p>
              <p style="color: #64748b; font-size: 11px; margin: 0;">
                This reminder was automatically sent 3 days before your payment due dates.
              </p>
            </div>
          </div>

          <!-- Footer Note -->
          <p style="text-align: center; color: #64748b; font-size: 11px; margin-top: 20px;">
            You received this email because you have upcoming payment reminders enabled.
            <br>Manage your notification preferences in the app settings.
          </p>
        </div>
      </body>
      </html>
    `;

    const emailResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${RESEND_API_KEY}`,
      },
      body: JSON.stringify({
        from: "FinTrack <onboarding@resend.dev>",
        to: [email],
        subject: `⏰ ${transactions.length} Payment${transactions.length > 1 ? 's' : ''} Due Soon - ${formatCurrency(totalExpenses, currency)}`,
        html: htmlContent,
      }),
    });

    const responseData = await emailResponse.json();
    console.log("Recurring reminder email sent successfully:", responseData);

    return new Response(JSON.stringify({ success: true, data: responseData }), {
      status: emailResponse.ok ? 200 : 400,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  } catch (error: any) {
    console.error("Error in send-recurring-reminder function:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);
