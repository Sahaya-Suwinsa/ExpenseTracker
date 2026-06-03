'use client';

import { useState, useEffect, useCallback } from 'react';
import PageWrapper from '@/components/PageWrapper';
import VisualCharts from '@/components/VisualCharts';
import ExpenseTable from '@/components/ExpenseTable';
import { DollarSign, Clock, CheckCircle, FileText, Landmark, User, PlusCircle } from 'lucide-react';
import Link from 'next/link';

function DashboardContent({ user }) {
  const [stats, setStats] = useState(null);
  const [recentExpenses, setRecentExpenses] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = useCallback(async () => {
    try {
      // 1. Fetch dashboard metrics
      const statsRes = await fetch('/api/dashboard');
      let statsData = { summary: {}, categoryBreakdown: [], monthlyTrends: [] };
      if (statsRes.ok) {
        statsData = await statsRes.json();
      }

      // 2. Fetch expenses (limit to recent entries)
      const expensesRes = await fetch('/api/expenses');
      let expensesData = { expenses: [] };
      if (expensesRes.ok) {
        expensesData = await expensesRes.json();
      }

      setStats(statsData);

      // Filter recent expenses:
      // Admins see all pending items needing attention. Employees see their recent submissions.
      if (user.role === 'admin') {
        const pending = expensesData.expenses.filter(e => e.status === 'Pending');
        setRecentExpenses(pending.slice(0, 5));
      } else {
        setRecentExpenses(expensesData.expenses.slice(0, 5));
      }
    } catch (err) {
      console.error('Failed to load dashboard data', err);
    } finally {
      setLoading(false);
    }
  }, [user.role]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const handleStatusChange = async (id, newStatus) => {
    try {
      const res = await fetch(`/api/expenses/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      if (res.ok) {
        fetchDashboardData();
      }
    } catch (err) {
      console.error('Failed to update status', err);
    }
  };

  const handleActualsSubmission = (expense) => {
    // Redirect to submission form prefilled with estimateId
    window.location.href = `/expenses/new?estimateId=${expense.id}`;
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem 0' }}>
        <div style={{ width: '30px', height: '30px', borderRadius: '50%', border: '2px solid var(--border-color)', borderTopColor: 'var(--primary)', animation: 'spin 1s linear infinite' }} />
      </div>
    );
  }

  const summary = stats?.summary || { totalExpenses: 0, pendingAmount: 0, approvedAmount: 0, reimbursedAmount: 0, expenseCount: 0 };
  const formatCurrency = (val) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);

  return (
    <div>
      {/* Header Panel */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ marginBottom: '0.25rem' }}>Welcome Back, {user.name.split(' ')[0]}!</h1>
          <p>Here is the financial summary for {user.role === 'admin' ? 'the company' : 'your submitted claims'}.</p>
        </div>
        {user.role != "admin" ? (
          <div>
            <Link href="/expenses/new" className="btn btn-primary">
              <PlusCircle size={16} />
              New Expense Claim
            </Link>
          </div>
        ) : null}
      </div>

      {/* Stats Cards */}
      <div className="stats-grid">
        <div className="card stat-card">
          <div className="stat-details">
            <span className="stat-label">Total spent / Actuals</span>
            <span className="stat-value">{formatCurrency(summary.totalExpenses)}</span>
          </div>
          <div className="stat-icon" style={{ backgroundColor: 'var(--primary-light)', color: 'var(--primary)' }}>
            <DollarSign size={24} />
          </div>
        </div>

        <div className="card stat-card">
          <div className="stat-details">
            <span className="stat-label">Pending Claim amount</span>
            <span className="stat-value">{formatCurrency(summary.pendingAmount)}</span>
          </div>
          <div className="stat-icon" style={{ backgroundColor: 'var(--color-pending-bg)', color: 'var(--color-pending)' }}>
            <Clock size={24} />
          </div>
        </div>

        <div className="card stat-card">
          <div className="stat-details">
            <span className="stat-label">Approved amount</span>
            <span className="stat-value">{formatCurrency(summary.approvedAmount)}</span>
          </div>
          <div className="stat-icon" style={{ backgroundColor: 'var(--color-approved-bg)', color: 'var(--color-approved)' }}>
            <CheckCircle size={24} />
          </div>
        </div>

        <div className="card stat-card">
          <div className="stat-details">
            <span className="stat-label">Total Expense logs</span>
            <span className="stat-value">{summary.expenseCount}</span>
          </div>
          <div className="stat-icon" style={{ backgroundColor: 'hsl(199, 40%, 90%)', color: 'var(--color-reimbursed)' }}>
            <FileText size={24} />
          </div>
        </div>
      </div>

      {/* Visual Analytics */}
      <VisualCharts
        categoryBreakdown={stats?.categoryBreakdown || []}
        monthlyTrends={stats?.monthlyTrends || []}
      />

      {/* Actionable List Section */}
      <div style={{ marginTop: '2.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h3>
            {user.role === 'admin' ? 'Recent Claims Awaiting Review' : 'Your Recent Submissions'}
          </h3>
          <Link href="/expenses" style={{ fontSize: '0.85rem', color: 'var(--primary)', fontWeight: '600', textDecoration: 'none' }}>
            View all expenses →
          </Link>
        </div>

        <ExpenseTable
          expenses={recentExpenses}
          user={user}
          onStatusChange={handleStatusChange}
          onSubmitActuals={handleActualsSubmission}
        />
      </div>
    </div>
  );
}

export default function Dashboard() {
  return (
    <PageWrapper>
      {({ user }) => <DashboardContent user={user} />}
    </PageWrapper>
  );
}
