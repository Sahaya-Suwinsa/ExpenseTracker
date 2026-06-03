import { NextResponse } from 'next/server';
import { getUserFromRequest } from '@/lib/auth';
import { db } from '@/lib/db';
import { sendNotificationAndEmail } from '@/lib/notification';

export async function GET(request, { params }) {
  try {
    const user = await getUserFromRequest();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const expense = await db.getExpenseById(id);

    if (!expense) {
      return NextResponse.json({ error: 'Expense not found' }, { status: 404 });
    }

    // Employees can only view their own expenses
    if (user.role !== 'admin' && expense.userId !== user.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    // If it's a travel actual, load the estimate for side-by-side comparison
    let comparisonEstimate = null;
    if (expense.category === 'Travel' && !expense.travelDetails?.isEstimate && expense.travelDetails?.estimateId) {
      comparisonEstimate = await db.getExpenseById(expense.travelDetails.estimateId);
    }
    // If it's a travel estimate, load the actuals (if submitted) for comparison
    let comparisonActual = null;
    if (expense.category === 'Travel' && expense.travelDetails?.isEstimate) {
      const allExpenses = await db.getExpenses();
      comparisonActual = allExpenses.find(e => e.travelDetails?.estimateId === expense.id);
    }

    return NextResponse.json({
      success: true,
      expense,
      comparison: {
        estimate: comparisonEstimate,
        actual: comparisonActual
      }
    });
  } catch (err) {
    console.error('Fetch Expense Detail API Error:', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function PATCH(request, { params }) {
  try {
    const user = await getUserFromRequest();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Only Admin can update status
    if (user.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden: Admins only' }, { status: 403 });
    }

    const { id } = await params;
    const expense = await db.getExpenseById(id);
    if (!expense) {
      return NextResponse.json({ error: 'Expense not found' }, { status: 404 });
    }

    const { status } = await request.json();
    const validStatuses = ['Pending', 'Approved', 'Rejected', 'Reimbursed'];
    if (!status || !validStatuses.includes(status)) {
      return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
    }

    // Update the record
    const updatedExpense = await db.updateExpense(id, { status });

    // Send in-app and simulated email notification to the employee
    let subject = `Expense Status Update: ${status}`;
    let message = `Your expense entry of $${expense.amount} for "${expense.description}" has been marked as ${status} by Sarah Connor (HR/Admin).`;

    if (expense.category === 'Travel') {
      const isEst = expense.travelDetails?.isEstimate;
      const typeStr = isEst ? 'Travel Estimate Request' : 'Travel Actual Expense';
      subject = `${typeStr} ${status}`;
      
      if (isEst && status === 'Approved') {
        message = `Your Travel Estimate Request for "${expense.travelDetails?.clientName}" (Est: $${expense.amount}) has been Approved! You may now proceed with bookings and actual travel. Once travel is complete, please submit your actual expenses.`;
      } else {
        message = `Your ${typeStr} for "${expense.travelDetails?.clientName}" (Amount: $${expense.amount}) has been marked as ${status}.`;
      }
    }

    await sendNotificationAndEmail({
      userId: expense.userId,
      subject,
      message
    });

    return NextResponse.json({ success: true, expense: updatedExpense });
  } catch (err) {
    console.error('Update Status API Error:', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
