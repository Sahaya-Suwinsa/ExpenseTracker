import { NextResponse } from 'next/server';
import { getUserFromRequest } from '@/lib/auth';
import { db } from '@/lib/db';

export async function GET() {
  try {
    const user = await getUserFromRequest();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    let expenses = await db.getExpenses();

    // Employees only see their own metrics
    if (user.role !== 'admin') {
      expenses = expenses.filter(e => e.userId === user.id);
    }

    // Exclude travel estimates from "Total Spent" calculations to avoid double-counting, 
    // since we count actual travel expenses when they are submitted.
    // If there are no actual expenses submitted yet, and the estimate is pending/approved, 
    // it's not a final "spent" expense yet, but we will count approved actuals or normal petty cash expenses.
    // Actually, let's include all non-estimate expenses, or estimates that don't have actuals.
    // Let's keep it simple: "spent" refers to actuals (isEstimate: false) and petty cash.
    const spentExpenses = expenses.filter(e => e.category === 'Petty Cash' || (e.category === 'Travel' && !e.travelDetails?.isEstimate));
    const estimateExpenses = expenses.filter(e => e.category === 'Travel' && e.travelDetails?.isEstimate);

    // Summary calculations
    const totalCount = spentExpenses.length + estimateExpenses.length;
    
    // Total spent/actuals
    const totalExpenses = spentExpenses.reduce((acc, curr) => acc + curr.amount, 0);

    // Pending amount
    const pendingAmount = expenses
      .filter(e => e.status === 'Pending')
      .reduce((acc, curr) => acc + curr.amount, 0);

    // Approved amount (Approved + Reimbursed)
    const approvedAmount = spentExpenses
      .filter(e => e.status === 'Approved' || e.status === 'Reimbursed')
      .reduce((acc, curr) => acc + curr.amount, 0);

    // Reimbursed amount specifically
    const reimbursedAmount = expenses
      .filter(e => e.status === 'Reimbursed')
      .reduce((acc, curr) => acc + curr.amount, 0);

    // Category breakdown (for charts)
    const categoryMap = {};
    expenses.forEach(e => {
      // For charts, let's classify by type (Food, Hotel, Train/Flight, Cab, etc.)
      const key = e.expenseType;
      categoryMap[key] = (categoryMap[key] || 0) + e.amount;
    });

    const categoryBreakdown = Object.keys(categoryMap).map(key => ({
      name: key,
      value: categoryMap[key]
    }));

    // Monthly trends (last 6 months)
    const monthlyMap = {};
    expenses.forEach(e => {
      if (!e.date) return;
      const month = e.date.substring(0, 7); // 'YYYY-MM'
      monthlyMap[month] = (monthlyMap[month] || 0) + e.amount;
    });

    // Sort months and take last 6
    const sortedMonths = Object.keys(monthlyMap).sort();
    const monthlyTrends = sortedMonths.map(month => ({
      month: month, // '2026-05'
      amount: monthlyMap[month]
    })).slice(-6);

    return NextResponse.json({
      success: true,
      summary: {
        totalExpenses,
        pendingAmount,
        approvedAmount,
        reimbursedAmount,
        expenseCount: totalCount
      },
      categoryBreakdown,
      monthlyTrends
    });
  } catch (err) {
    console.error('Dashboard Stats API Error:', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
