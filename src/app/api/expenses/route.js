import { NextResponse } from 'next/server';
import { getUserFromRequest } from '@/lib/auth';
import { db } from '@/lib/db';
import { sendNotificationAndEmail } from '@/lib/notification';

export async function GET(request) {
  try {
    const user = await getUserFromRequest();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search')?.toLowerCase() || '';
    const category = searchParams.get('category') || '';
    const expenseType = searchParams.get('expenseType') || '';
    const status = searchParams.get('status') || '';
    const startDate = searchParams.get('startDate') || '';
    const endDate = searchParams.get('endDate') || '';

    let expenses = await db.getExpenses();

    // 1. Filter by employee if not admin
    if (user.role !== 'admin') {
      expenses = expenses.filter(e => e.userId === user.id);
    }

    // 2. Filter by search term (employee name, description, client name, purpose, locations)
    if (search) {
      expenses = expenses.filter(e => {
        const matchText = (
          (e.employeeName || '') + ' ' +
          (e.description || '') + ' ' +
          (e.expenseType || '') + ' ' +
          (e.travelDetails?.clientName || '') + ' ' +
          (e.travelDetails?.purpose || '') + ' ' +
          (e.travelDetails?.fromLocation || '') + ' ' +
          (e.travelDetails?.toLocation || '')
        ).toLowerCase();
        return matchText.includes(search);
      });
    }

    // 3. Filter by category
    if (category) {
      expenses = expenses.filter(e => e.category === category);
    }

    // 4. Filter by expenseType
    if (expenseType) {
      expenses = expenses.filter(e => e.expenseType === expenseType);
    }

    // 5. Filter by status
    if (status) {
      expenses = expenses.filter(e => e.status === status);
    }

    // 6. Filter by dates
    if (startDate) {
      expenses = expenses.filter(e => e.date >= startDate);
    }
    if (endDate) {
      expenses = expenses.filter(e => e.date <= endDate);
    }

    // Sort by date descending, then by createdAt descending
    expenses.sort((a, b) => {
      const dateCompare = new Date(b.date) - new Date(a.date);
      if (dateCompare !== 0) return dateCompare;
      return new Date(b.createdAt) - new Date(a.createdAt);
    });

    return NextResponse.json({ success: true, expenses });
  } catch (err) {
    console.error('Fetch Expenses API Error:', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const user = await getUserFromRequest();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const {
      category, // 'Travel' or 'Petty Cash'
      expenseType, // 'Food', 'Local Travel', 'Train/Flight', 'Hotel', 'Miscellaneous'
      date,
      amount,
      description,
      paymentMode, // 'Cash', 'UPI', 'Card'
      receipt, // base64 string
      travelDetails // object with specific fields
    } = body;

    // Validate core fields
    if (!category || !expenseType || !date || amount === undefined || !description || !paymentMode) {
      return NextResponse.json(
        { error: 'Please provide all mandatory fields.' },
        { status: 400 }
      );
    }

    const numericAmount = parseFloat(amount);
    if (isNaN(numericAmount) || numericAmount < 0) {
      return NextResponse.json(
        { error: 'Amount must be a positive number.' },
        { status: 400 }
      );
    }

    let parsedTravelDetails = null;
    let initialStatus = 'Pending';

    if (category === 'Travel') {
      if (!travelDetails) {
        return NextResponse.json(
          { error: 'Travel details are required for travel expenses.' },
          { status: 400 }
        );
      }

      const { clientName, purpose, fromLocation, toLocation, estimatedAmount, isEstimate, estimateId } = travelDetails;

      if (!clientName || !purpose || !fromLocation || !toLocation) {
        return NextResponse.json(
          { error: 'Please fill in all travel route details.' },
          { status: 400 }
        );
      }

      const numEstimated = parseFloat(estimatedAmount);
      if (isNaN(numEstimated) || numEstimated < 0) {
        return NextResponse.json(
          { error: 'Estimated amount must be a positive number.' },
          { status: 400 }
        );
      }

      parsedTravelDetails = {
        clientName,
        purpose,
        fromLocation,
        toLocation,
        estimatedAmount: numEstimated,
        actualAmount: isEstimate ? null : numericAmount,
        isEstimate: !!isEstimate,
        estimateId: estimateId || null
      };

      // Set initial status to Pending
      initialStatus = 'Pending';
    }

    // Create entry in database
    const newExpense = await db.createExpense({
      userId: user.id,
      employeeName: user.name,
      category,
      expenseType,
      date,
      amount: numericAmount,
      description,
      paymentMode,
      receipt,
      status: initialStatus,
      travelDetails: parsedTravelDetails
    });

    // Notify admins of new submission
    const admins = (await db.getUsers()).filter(u => u.role === 'admin');
    
    let notificationMsg = '';
    if (category === 'Travel') {
      if (parsedTravelDetails.isEstimate) {
        notificationMsg = `New Travel Estimate Request: ${user.name} submitted a trip quotation for ${parsedTravelDetails.clientName} (Est: $${parsedTravelDetails.estimatedAmount})`;
      } else {
        notificationMsg = `New Travel Actuals Submitted: ${user.name} completed travel to ${parsedTravelDetails.toLocation} for ${parsedTravelDetails.clientName} (Actual: $${numericAmount} vs Est: $${parsedTravelDetails.estimatedAmount})`;
        // Also update estimate record in database if referenced
        if (parsedTravelDetails.estimateId) {
          const estimateRecord = await db.getExpenseById(parsedTravelDetails.estimateId);
          if (estimateRecord && estimateRecord.travelDetails) {
            await db.updateExpense(parsedTravelDetails.estimateId, {
              travelDetails: {
                ...estimateRecord.travelDetails,
                actualAmount: numericAmount
              }
            });
          }
        }
      }
    } else {
      notificationMsg = `New Petty Cash Expense: ${user.name} submitted a $${numericAmount} entry for ${expenseType}`;
    }

    // Dispatch notifications to all admins
    await Promise.all(admins.map(admin =>
      sendNotificationAndEmail({
        userId: admin.id,
        subject: `New Expense Submission - ${user.name}`,
        message: notificationMsg
      })
    ));

    return NextResponse.json({ success: true, expense: newExpense }, { status: 201 });
  } catch (err) {
    console.error('Create Expense API Error:', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
