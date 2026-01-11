import { serve } from "https://deno.land/std@0.190.0/http/server.ts";

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface CategoryData {
  name: string;
  amount: number;
  percentage: number;
  color: string;
}

interface MonthlyReportRequest {
  email: string;
  name: string;
  month: string;
  year: string;
  currency: string;
  totalIncome: number;
  totalExpenses: number;
  balance: number;
  savingsRate: number;
  transactionCount: number;
  topCategories: CategoryData[];
  insights: string[];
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
    const data: MonthlyReportRequest = await req.json();
    const {
      email,
      name,
      month,
      year,
      currency,
      totalIncome,
      totalExpenses,
      balance,
      savingsRate,
      transactionCount,
      topCategories,
      insights,
    } = data;

    const categoryRows = topCategories
      .slice(0, 5)
      .map(
        (cat) => `
          <tr>
            <td style="padding: 12px 0; border-bottom: 1px solid #e5e7eb;">
              <span style="display: inline-block; width: 12px; height: 12px; border-radius: 50%; background: ${cat.color || '#10B981'}; margin-right: 10px; vertical-align: middle;"></span>
              ${cat.name}
            </td>
            <td style="padding: 12px 0; text-align: right; border-bottom: 1px solid #e5e7eb; font-weight: 600;">
              ${formatCurrency(cat.amount, currency)}
            </td>
            <td style="padding: 12px 0; text-align: right; border-bottom: 1px solid #e5e7eb; color: #6B7280;">
              ${cat.percentage.toFixed(1)}%
            </td>
          </tr>
        `
      )
      .join('');

    const insightItems = insights
      .slice(0, 3)
      .map(
        (insight) => `
          <li style="padding: 8px 0; border-bottom: 1px solid #f3f4f6; color: #374151;">
            💡 ${insight}
          </li>
        `
      )
      .join('');

    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Monthly Financial Report</title>
      </head>
      <body style="margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); min-height: 100vh;">
        <div style="max-width: 600px; margin: 0 auto; padding: 40px 20px;">
          <!-- Header -->
          <div style="text-align: center; margin-bottom: 30px;">
            <h1 style="color: #10B981; font-size: 32px; margin: 0 0 10px 0;">📊 FinTrack</h1>
            <p style="color: #94a3b8; font-size: 14px; margin: 0;">Monthly Financial Report</p>
          </div>

          <!-- Main Card -->
          <div style="background: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 10px 40px rgba(0, 0, 0, 0.3);">
            <!-- Header Banner -->
            <div style="background: linear-gradient(135deg, #10B981 0%, #059669 100%); padding: 30px; text-align: center;">
              <h2 style="color: #ffffff; margin: 0 0 5px 0; font-size: 24px;">Hi ${name}! 👋</h2>
              <p style="color: rgba(255,255,255,0.9); margin: 0; font-size: 16px;">
                Here's your financial summary for <strong>${month} ${year}</strong>
              </p>
            </div>

            <!-- Summary Stats -->
            <div style="padding: 30px; background: #f8fafc;">
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td width="33%" style="padding: 10px;">
                    <div style="background: #ffffff; padding: 20px; border-radius: 12px; text-align: center; border: 1px solid #e2e8f0;">
                      <p style="color: #6B7280; font-size: 12px; margin: 0 0 5px 0; text-transform: uppercase;">Income</p>
                      <p style="color: #10B981; font-size: 18px; font-weight: bold; margin: 0;">
                        ${formatCurrency(totalIncome, currency)}
                      </p>
                    </div>
                  </td>
                  <td width="33%" style="padding: 10px;">
                    <div style="background: #ffffff; padding: 20px; border-radius: 12px; text-align: center; border: 1px solid #e2e8f0;">
                      <p style="color: #6B7280; font-size: 12px; margin: 0 0 5px 0; text-transform: uppercase;">Expenses</p>
                      <p style="color: #EF4444; font-size: 18px; font-weight: bold; margin: 0;">
                        ${formatCurrency(totalExpenses, currency)}
                      </p>
                    </div>
                  </td>
                  <td width="33%" style="padding: 10px;">
                    <div style="background: #ffffff; padding: 20px; border-radius: 12px; text-align: center; border: 1px solid #e2e8f0;">
                      <p style="color: #6B7280; font-size: 12px; margin: 0 0 5px 0; text-transform: uppercase;">Balance</p>
                      <p style="color: ${balance >= 0 ? '#10B981' : '#EF4444'}; font-size: 18px; font-weight: bold; margin: 0;">
                        ${formatCurrency(balance, currency)}
                      </p>
                    </div>
                  </td>
                </tr>
              </table>

              <div style="margin-top: 15px; background: #ffffff; padding: 20px; border-radius: 12px; text-align: center; border: 1px solid #e2e8f0;">
                <p style="color: #6B7280; font-size: 12px; margin: 0 0 5px 0; text-transform: uppercase;">Savings Rate</p>
                <p style="color: ${savingsRate >= 20 ? '#10B981' : savingsRate >= 0 ? '#F59E0B' : '#EF4444'}; font-size: 28px; font-weight: bold; margin: 0;">
                  ${savingsRate.toFixed(1)}%
                </p>
                <p style="color: #9CA3AF; font-size: 12px; margin: 5px 0 0 0;">
                  ${transactionCount} transactions this month
                </p>
              </div>
            </div>

            <!-- Top Spending Categories -->
            ${topCategories.length > 0 ? `
              <div style="padding: 30px; border-top: 1px solid #e5e7eb;">
                <h3 style="color: #111827; margin: 0 0 20px 0; font-size: 18px;">📈 Top Spending Categories</h3>
                <table style="width: 100%; border-collapse: collapse;">
                  <thead>
                    <tr style="color: #6B7280; font-size: 12px; text-transform: uppercase;">
                      <th style="text-align: left; padding-bottom: 10px;">Category</th>
                      <th style="text-align: right; padding-bottom: 10px;">Amount</th>
                      <th style="text-align: right; padding-bottom: 10px;">%</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${categoryRows}
                  </tbody>
                </table>
              </div>
            ` : ''}

            <!-- AI Insights -->
            ${insights.length > 0 ? `
              <div style="padding: 30px; background: #f0fdf4; border-top: 1px solid #dcfce7;">
                <h3 style="color: #15803d; margin: 0 0 15px 0; font-size: 18px;">✨ AI Insights</h3>
                <ul style="margin: 0; padding: 0; list-style: none;">
                  ${insightItems}
                </ul>
              </div>
            ` : ''}

            <!-- Footer -->
            <div style="padding: 25px 30px; background: #1e293b; text-align: center;">
              <p style="color: #94a3b8; font-size: 12px; margin: 0 0 10px 0;">
                Keep tracking your finances for better financial health! 💪
              </p>
              <p style="color: #64748b; font-size: 11px; margin: 0;">
                This report was automatically generated by FinTrack.
              </p>
            </div>
          </div>

          <!-- Footer Note -->
          <p style="text-align: center; color: #64748b; font-size: 11px; margin-top: 20px;">
            You received this email because you're subscribed to monthly reports.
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
        subject: `📊 Your ${month} ${year} Financial Report`,
        html: htmlContent,
      }),
    });

    const responseData = await emailResponse.json();
    console.log("Monthly report email sent successfully:", responseData);

    return new Response(JSON.stringify({ success: true, data: responseData }), {
      status: emailResponse.ok ? 200 : 400,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  } catch (error: any) {
    console.error("Error in send-monthly-report function:", error);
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
