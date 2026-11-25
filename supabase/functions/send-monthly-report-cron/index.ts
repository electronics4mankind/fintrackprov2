import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.89.0";
import { corsHeaders, getConfirmedAuthEmail, requireCronSecret } from "../_shared/auth.ts";


const COLORS = [
  '#10B981', '#EF4444', '#3B82F6', '#F59E0B', '#8B5CF6',
  '#EC4899', '#14B8A6', '#F97316', '#22C55E', '#06B6D4',
];

const CATEGORY_LABELS: Record<string, string> = {
  salary: 'Salary',
  freelance: 'Freelance',
  investment: 'Investment',
  gift: 'Gift',
  borrowed: 'Borrowed',
  food: 'Food & Dining',
  transport: 'Transport',
  local_travel: 'Local Travel',
  utilities: 'Utilities',
  entertainment: 'Entertainment',
  shopping: 'Shopping',
  health: 'Health',
  education: 'Education',
  rent: 'Rent',
  insurance: 'Insurance',
  savings: 'Savings',
  credit_card_emi: 'Credit Card EMI',
  home_loan_emi: 'Home Loan EMI',
  personal_loan_emi: 'Personal Loan EMI',
  other: 'Other',
};

function formatCurrency(amount: number, currency: string): string {
  const symbols: Record<string, string> = {
    USD: '$', EUR: '€', GBP: '£', INR: '₹', JPY: '¥',
    AUD: 'A$', CAD: 'C$', CHF: 'CHF', CNY: '¥', KRW: '₩',
  };
  const symbol = symbols[currency] || currency;
  return `${symbol}${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  const cronError = requireCronSecret(req);
  if (cronError) return cronError;

  try {

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const resendApiKey = Deno.env.get('RESEND_API_KEY');

    if (!resendApiKey) {
      console.error('RESEND_API_KEY not configured');
      return new Response(JSON.stringify({ error: 'Email service not configured' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Get all users who opted in for monthly reports
    const { data: profiles, error: profilesError } = await supabase
      .from('profiles')
      .select('user_id, name, currency_code, email_monthly_report')
      .eq('email_monthly_report', true);

    if (profilesError) throw profilesError;

    if (!profiles || profiles.length === 0) {
      console.log('No users opted in for monthly reports');
      return new Response(JSON.stringify({ message: 'No users to send reports to' }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const now = new Date();
    const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0);
    const monthName = lastMonth.toLocaleString('default', { month: 'long' });
    const year = lastMonth.getFullYear().toString();

    let successCount = 0;
    let errorCount = 0;

    for (const profile of profiles) {
      try {
        const { data: authUserData, error: authUserError } = await supabase.auth.admin
          .getUserById(profile.user_id);
        const recipientEmail = getConfirmedAuthEmail(authUserData.user);
        if (authUserError || !recipientEmail) {
          console.warn('Skipping monthly report for an account without a confirmed email.');
          continue;
        }

        // Fetch user's transactions for last month
        const { data: transactions, error: txError } = await supabase
          .from('transactions')
          .select('*')
          .eq('user_id', profile.user_id)
          .gte('date', lastMonth.toISOString().split('T')[0])
          .lte('date', lastMonthEnd.toISOString().split('T')[0]);

        if (txError) throw txError;

        const currency = profile.currency_code || 'USD';
        const monthTransactions = transactions || [];

        const totalIncome = monthTransactions
          .filter((t: any) => t.type === 'income')
          .reduce((sum: number, t: any) => sum + t.amount, 0);

        const totalExpenses = monthTransactions
          .filter((t: any) => t.type === 'expense')
          .reduce((sum: number, t: any) => sum + t.amount, 0);

        const balance = totalIncome - totalExpenses;
        const savingsRate = totalIncome > 0 ? ((totalIncome - totalExpenses) / totalIncome) * 100 : 0;

        // Calculate category breakdown
        const categoryTotals: Record<string, number> = {};
        monthTransactions
          .filter((t: any) => t.type === 'expense')
          .forEach((t: any) => {
            const label = CATEGORY_LABELS[t.category] || t.category;
            categoryTotals[label] = (categoryTotals[label] || 0) + t.amount;
          });

        const topCategories = Object.entries(categoryTotals)
          .map(([name, amount], index) => ({
            name,
            amount,
            percentage: totalExpenses > 0 ? (amount / totalExpenses) * 100 : 0,
            color: COLORS[index % COLORS.length],
          }))
          .sort((a, b) => b.amount - a.amount)
          .slice(0, 5);

        // Build email HTML
        const emailHtml = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Monthly Financial Report</title>
</head>
<body style="margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #0f0f23;">
  <div style="max-width: 600px; margin: 0 auto; padding: 40px 20px;">
    <div style="background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%); border-radius: 20px; padding: 30px; color: white;">
      <h1 style="margin: 0 0 10px 0; font-size: 28px; color: #10b981;">📊 Monthly Financial Report</h1>
      <p style="margin: 0; color: #a1a1aa; font-size: 16px;">${monthName} ${year}</p>
      
      <p style="margin: 20px 0; font-size: 16px; color: #e4e4e7;">Hello ${profile.name || 'there'},</p>
      <p style="margin: 0 0 30px 0; font-size: 16px; color: #a1a1aa;">Here's your financial summary for ${monthName}.</p>
      
      <div style="display: flex; flex-wrap: wrap; gap: 15px; margin-bottom: 30px;">
        <div style="flex: 1; min-width: 120px; background: rgba(16, 185, 129, 0.1); border-radius: 12px; padding: 20px; text-align: center;">
          <p style="margin: 0; font-size: 12px; color: #10b981; text-transform: uppercase;">Income</p>
          <p style="margin: 5px 0 0 0; font-size: 22px; font-weight: bold; color: #10b981;">${formatCurrency(totalIncome, currency)}</p>
        </div>
        <div style="flex: 1; min-width: 120px; background: rgba(239, 68, 68, 0.1); border-radius: 12px; padding: 20px; text-align: center;">
          <p style="margin: 0; font-size: 12px; color: #ef4444; text-transform: uppercase;">Expenses</p>
          <p style="margin: 5px 0 0 0; font-size: 22px; font-weight: bold; color: #ef4444;">${formatCurrency(totalExpenses, currency)}</p>
        </div>
        <div style="flex: 1; min-width: 120px; background: rgba(59, 130, 246, 0.1); border-radius: 12px; padding: 20px; text-align: center;">
          <p style="margin: 0; font-size: 12px; color: #3b82f6; text-transform: uppercase;">Balance</p>
          <p style="margin: 5px 0 0 0; font-size: 22px; font-weight: bold; color: ${balance >= 0 ? '#10b981' : '#ef4444'};">${formatCurrency(balance, currency)}</p>
        </div>
      </div>
      
      <div style="background: rgba(255, 255, 255, 0.05); border-radius: 12px; padding: 20px; margin-bottom: 30px;">
        <h3 style="margin: 0 0 15px 0; font-size: 18px; color: #e4e4e7;">💰 Savings Rate</h3>
        <div style="background: rgba(255, 255, 255, 0.1); border-radius: 8px; height: 12px; overflow: hidden;">
          <div style="background: linear-gradient(90deg, #10b981, #059669); height: 100%; width: ${Math.min(savingsRate, 100)}%; border-radius: 8px;"></div>
        </div>
        <p style="margin: 10px 0 0 0; font-size: 14px; color: #a1a1aa;">You saved <strong style="color: #10b981;">${savingsRate.toFixed(1)}%</strong> of your income this month</p>
      </div>
      
      ${topCategories.length > 0 ? `
      <div style="background: rgba(255, 255, 255, 0.05); border-radius: 12px; padding: 20px;">
        <h3 style="margin: 0 0 15px 0; font-size: 18px; color: #e4e4e7;">📈 Top Spending Categories</h3>
        ${topCategories.map(cat => `
          <div style="margin-bottom: 12px;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 5px;">
              <span style="font-size: 14px; color: #e4e4e7;">${cat.name}</span>
              <span style="font-size: 14px; font-weight: bold; color: ${cat.color};">${formatCurrency(cat.amount, currency)} (${cat.percentage.toFixed(0)}%)</span>
            </div>
            <div style="background: rgba(255, 255, 255, 0.1); border-radius: 4px; height: 6px; overflow: hidden;">
              <div style="background: ${cat.color}; height: 100%; width: ${cat.percentage}%; border-radius: 4px;"></div>
            </div>
          </div>
        `).join('')}
      </div>
      ` : ''}
      
      <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid rgba(255, 255, 255, 0.1); text-align: center;">
        <p style="margin: 0; font-size: 14px; color: #71717a;">This report was generated automatically by FinTrack.</p>
      </div>
    </div>
  </div>
</body>
</html>`;

        // Send email via Resend
        const emailResponse = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${resendApiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: 'FinTrack <onboarding@resend.dev>',
            to: [recipientEmail],
            subject: `📊 Your ${monthName} ${year} Financial Report`,
            html: emailHtml,
          }),
        });

        if (!emailResponse.ok) {
          throw new Error(`Failed to send email: ${emailResponse.statusText}`);
        }

        successCount++;
        console.log('Monthly report sent successfully.');
      } catch {
        console.error('Monthly report delivery failed for one account.');
        errorCount++;
      }
    }

    console.log(`Monthly reports: ${successCount} sent, ${errorCount} failed`);

    return new Response(JSON.stringify({ 
      message: `Sent ${successCount} monthly reports`,
      success: successCount,
      failed: errorCount,
    }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error: any) {
    console.error('Error in monthly report cron:', error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
};

serve(handler);
