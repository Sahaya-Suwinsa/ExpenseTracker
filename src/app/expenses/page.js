'use client';

import { useState, useEffect, useCallback } from 'react';
import PageWrapper from '@/components/PageWrapper';
import ExpenseTable from '@/components/ExpenseTable';
import { Search, Download, Printer, Filter, X, Plus } from 'lucide-react';
import Link from 'next/link';

function ExpensesListContent({ user }) {
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filter States
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [expenseType, setExpenseType] = useState('');
  const [status, setStatus] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const fetchExpenses = useCallback(async () => {
    setLoading(true);
    try {
      // Build query string
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (category) params.append('category', category);
      if (expenseType) params.append('expenseType', expenseType);
      if (status) params.append('status', status);
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);

      const res = await fetch(`/api/expenses?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setExpenses(data.expenses || []);
      }
    } catch (err) {
      console.error('Failed to load expenses', err);
    } finally {
      setLoading(false);
    }
  }, [search, category, expenseType, status, startDate, endDate]);

  useEffect(() => {
    // Debounce search inputs by 300ms
    const timer = setTimeout(() => {
      fetchExpenses();
    }, 300);
    return () => clearTimeout(timer);
  }, [fetchExpenses]);

  const handleStatusChange = async (id, newStatus) => {
    try {
      const res = await fetch(`/api/expenses/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      if (res.ok) {
        fetchExpenses();
      }
    } catch (err) {
      console.error('Failed to update status', err);
    }
  };

  const handleActualsSubmission = (expense) => {
    // Redirect to submission form prefilled with estimateId
    window.location.href = `/expenses/new?estimateId=${expense.id}`;
  };

  const clearFilters = () => {
    setSearch('');
    setCategory('');
    setExpenseType('');
    setStatus('');
    setStartDate('');
    setEndDate('');
  };

  // CSV Generator
  const handleExportCSV = () => {
    if (expenses.length === 0) return;

    // Headers
    const headers = [
      'Date',
      'Employee Name',
      'Category',
      'Expense Type',
      'Description',
      'Amount',
      'Payment Mode',
      'Status',
      'Client Name',
      'Purpose of Visit',
      'From Location',
      'ToLocation',
      'Estimated Cost',
      'Created Timestamp'
    ];

    // Map rows
    const rows = expenses.map(e => [
      e.date,
      `"${e.employeeName.replace(/"/g, '""')}"`,
      e.category,
      e.expenseType,
      `"${e.description.replace(/"/g, '""')}"`,
      e.amount.toFixed(2),
      e.paymentMode,
      e.status,
      e.travelDetails ? `"${e.travelDetails.clientName.replace(/"/g, '""')}"` : '',
      e.travelDetails ? `"${e.travelDetails.purpose.replace(/"/g, '""')}"` : '',
      e.travelDetails ? `"${e.travelDetails.fromLocation.replace(/"/g, '""')}"` : '',
      e.travelDetails ? `"${e.travelDetails.toLocation.replace(/"/g, '""')}"` : '',
      e.travelDetails && e.travelDetails.estimatedAmount ? e.travelDetails.estimatedAmount.toFixed(2) : '',
      e.createdAt
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `Expense_Report_${new Date().toISOString().substring(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrintPDF = () => {
    window.print();
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }} className="no-print">
        <div>
          <h1 style={{ marginBottom: '0.25rem' }}>Expense Claims Logs</h1>
          <p>Browse, filter, export, and review the company's financial claims details.</p>
        </div>
        {user.role != 'admin' ? (
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <Link href="/expenses/new" className="btn btn-primary">
              <Plus size={16} />
              Submit Expense
            </Link>
          </div>) : null}

      </div>

      {/* Filter Options */}
      <div className="card no-print" style={{ marginBottom: '2rem' }}>
        <h4 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
          <Filter size={16} style={{ color: 'var(--primary)' }} />
          Filter Parameters
        </h4>

        <div className="filter-bar">
          {/* Text Search */}
          <div className="filter-item filter-search-input">
            <label htmlFor="search-filter">Search</label>
            <div style={{ position: 'relative', marginTop: '0.25rem' }}>
              <Search size={16} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input
                id="search-filter"
                type="text"
                placeholder="Search employee, route, description..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{ paddingLeft: '32px' }}
              />
            </div>
          </div>

          {/* Category */}
          <div className="filter-item">
            <label htmlFor="category-filter">Category</label>
            <select
              id="category-filter"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              style={{ marginTop: '0.25rem' }}
            >
              <option value="">All Categories</option>
              <option value="Petty Cash">☕ Petty Cash</option>
              <option value="Travel">✈️ Travel</option>
            </select>
          </div>

          {/* Expense Type */}
          <div className="filter-item">
            <label htmlFor="type-filter">Type</label>
            <select
              id="type-filter"
              value={expenseType}
              onChange={(e) => setExpenseType(e.target.value)}
              style={{ marginTop: '0.25rem' }}
            >
              <option value="">All Types</option>
              <option value="Food">Food / Dining</option>
              <option value="Local Travel">Local Travel</option>
              <option value="Train/Flight">Train/Flight</option>
              <option value="Hotel">Hotel / Stay</option>
              <option value="Miscellaneous">Miscellaneous</option>
            </select>
          </div>

          {/* Workflow Status */}
          <div className="filter-item">
            <label htmlFor="status-filter">Status</label>
            <select
              id="status-filter"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              style={{ marginTop: '0.25rem' }}
            >
              <option value="">All Statuses</option>
              <option value="Pending">Pending Approval</option>
              <option value="Approved">Approved</option>
              <option value="Rejected">Rejected</option>
              <option value="Reimbursed">Reimbursed</option>
            </select>
          </div>
        </div>

        {/* Date Ranges */}
        <div className="filter-bar" style={{ marginTop: '0.5rem' }}>
          <div className="filter-item">
            <label htmlFor="start-date-filter">Start Date</label>
            <input
              id="start-date-filter"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              style={{ marginTop: '0.25rem' }}
            />
          </div>

          <div className="filter-item">
            <label htmlFor="end-date-filter">End Date</label>
            <input
              id="end-date-filter"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              style={{ marginTop: '0.25rem' }}
            />
          </div>

          {/* Reset Filters */}
          {(search || category || expenseType || status || startDate || endDate) && (
            <button
              className="btn btn-secondary"
              onClick={clearFilters}
              style={{ alignSelf: 'flex-end', height: '38px', gap: '0.35rem' }}
            >
              <X size={14} />
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* Export Actions and Result Summary */}
      <div className="table-actions no-print">
        <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
          Showing <strong>{expenses.length}</strong> matching records.
        </span>
        <div className="action-buttons">
          <button
            className="btn btn-secondary"
            onClick={handleExportCSV}
            disabled={expenses.length === 0}
            title="Export data to Excel/CSV"
          >
            <Download size={14} />
            Export to Excel
          </button>
          <button
            className="btn btn-secondary"
            onClick={handlePrintPDF}
            disabled={expenses.length === 0}
            title="Print report or save to PDF"
          >
            <Printer size={14} />
            Export to PDF
          </button>
        </div>
      </div>

      {/* PDF PRINT HEADER (only visible during printing) */}
      <div className="print-only" style={{ display: 'none', marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '20pt', borderBottom: '2px solid #000', paddingBottom: '5px' }}>
          Company Expense Claims Audit Report
        </h1>
        <p style={{ fontSize: '10pt', color: '#555' }}>
          Generated: {new Date().toLocaleString()} | Requested by: {user.name} ({user.role})
        </p>
        <p style={{ fontSize: '10pt', color: '#555', marginTop: '5px' }}>
          Filters applied: {category || 'All Categories'} | {status || 'All Statuses'} | Date Range: {startDate || 'Beginning'} to {endDate || 'Today'}
        </p>
      </div>

      {/* Data Table */}
      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem 0' }}>
          <div style={{ width: '30px', height: '30px', borderRadius: '50%', border: '2px solid var(--border-color)', borderTopColor: 'var(--primary)', animation: 'spin 1s linear infinite' }} />
        </div>
      ) : (
        <ExpenseTable
          expenses={expenses}
          user={user}
          onStatusChange={handleStatusChange}
          onSubmitActuals={handleActualsSubmission}
        />
      )}

      {/* Print styles */}
      <style jsx global>{`
        @media print {
          .no-print {
            display: none !important;
          }
          .print-only {
            display: block !important;
          }
          body {
            background-color: #fff !important;
            color: #000 !important;
            font-size: 10pt !important;
          }
          .table-container {
            border: none !important;
            box-shadow: none !important;
            border-radius: 0 !important;
            margin-top: 0 !important;
          }
          table {
            border: 1px solid #ddd !important;
          }
          th {
            background-color: #f5f5f5 !important;
            color: #000 !important;
            border-bottom: 2px solid #000 !important;
            padding: 8px !important;
          }
          td {
            padding: 8px !important;
            border-bottom: 1px solid #ddd !important;
          }
          .badge {
            border: 1px solid #999 !important;
            padding: 2px 6px !important;
            border-radius: 4px !important;
            font-size: 8pt !important;
            background: none !important;
            color: #000 !important;
          }
          .category-tag {
            border: 1px solid #ccc !important;
            padding: 1px 4px !important;
            background: none !important;
            color: #000 !important;
          }
        }
      `}</style>
    </div>
  );
}

export default function ExpensesList() {
  return (
    <PageWrapper>
      {({ user }) => <ExpensesListContent user={user} />}
    </PageWrapper>
  );
}
