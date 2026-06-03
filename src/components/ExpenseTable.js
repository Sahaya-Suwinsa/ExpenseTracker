'use client';

import { useState } from 'react';
import { Eye, Check, X, CreditCard, RefreshCw, Landmark, Route } from 'lucide-react';
import ReceiptModal from './ReceiptModal';

export default function ExpenseTable({ expenses = [], user, onStatusChange, onSubmitActuals }) {
  const [activeReceipt, setActiveReceipt] = useState(null);

  const getStatusBadgeClass = (status) => {
    switch (status) {
      case 'Pending': return 'badge badge-pending';
      case 'Approved': return 'badge badge-approved';
      case 'Rejected': return 'badge badge-rejected';
      case 'Reimbursed': return 'badge badge-reimbursed';
      default: return 'badge';
    }
  };

  const getPaymentIcon = (mode) => {
    switch (mode) {
      case 'Card': return <CreditCard size={14} style={{ marginRight: '4px', verticalAlign: 'middle' }} />;
      case 'UPI': return <RefreshCw size={14} style={{ marginRight: '4px', verticalAlign: 'middle' }} />;
      default: return <Landmark size={14} style={{ marginRight: '4px', verticalAlign: 'middle' }} />;
    }
  };

  const formatCurrency = (val) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);
  };

  return (
    <div className="table-container">
      {expenses.length === 0 ? (
        <div style={{ padding: '3rem 1rem', textAlign: 'center', color: 'var(--text-muted)' }}>
          No expenses found matching the selected filters.
        </div>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Employee Name</th>
              <th>Category / Type</th>
              <th>Description / Travel Route</th>
              <th>Amount</th>
              <th>Status</th>
              <th>Receipt</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {expenses.map((expense) => {
              const isTravel = expense.category === 'Travel';
              const isEstimate = isTravel && expense.travelDetails?.isEstimate;
              const hasActualsSubmitted = isEstimate && expense.travelDetails?.actualAmount !== null;

              return (
                <tr key={expense.id}>
                  {/* Date */}
                  <td style={{ whiteSpace: 'nowrap' }}>
                    {expense.date}
                  </td>

                  {/* Employee Name */}
                  <td style={{ fontWeight: '500' }}>
                    {expense.employeeName}
                  </td>

                  {/* Category / Type */}
                  <td>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', alignItems: 'flex-start' }}>
                      <span className={`category-tag ${isTravel ? 'category-tag-travel' : ''}`}>
                        {expense.category} {isTravel && (isEstimate ? '(Estimate)' : '(Actual)')}
                      </span>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        {expense.expenseType}
                      </span>
                    </div>
                  </td>

                  {/* Description / Route */}
                  <td>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                      <span style={{ fontWeight: '500' }}>{expense.description}</span>
                      {isTravel && expense.travelDetails && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          <Route size={12} style={{ color: 'var(--primary)' }} />
                          <span>
                            <strong>{expense.travelDetails.fromLocation}</strong> to <strong>{expense.travelDetails.toLocation}</strong> (Client: {expense.travelDetails.clientName})
                          </span>
                        </div>
                      )}
                      {/* Compare estimate vs actual inline for travel */}
                      {isTravel && expense.travelDetails && (
                        <div style={{ fontSize: '0.75rem', marginTop: '0.25rem' }}>
                          {isEstimate ? (
                            expense.travelDetails.actualAmount ? (
                              <span style={{ color: 'var(--color-reimbursed)', fontWeight: '600' }}>
                                Actuals Filed: {formatCurrency(expense.travelDetails.actualAmount)}
                              </span>
                            ) : (
                              <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>
                                No actual expenses logged yet.
                              </span>
                            )
                          ) : (
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                              <span style={{ color: 'var(--text-muted)' }}>
                                Est: {formatCurrency(expense.travelDetails.estimatedAmount)}
                              </span>
                              <span style={{ fontWeight: '600', color: expense.amount > expense.travelDetails.estimatedAmount ? 'var(--color-rejected)' : 'var(--color-approved)' }}>
                                Actual: {formatCurrency(expense.amount)} 
                                ({expense.amount > expense.travelDetails.estimatedAmount ? 'Over budget' : 'On budget'})
                              </span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </td>

                  {/* Amount & Pay Mode */}
                  <td style={{ whiteSpace: 'nowrap' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
                      <span style={{ fontWeight: '700', fontSize: '1rem' }}>
                        {formatCurrency(expense.amount)}
                      </span>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center' }}>
                        {getPaymentIcon(expense.paymentMode)}
                        {expense.paymentMode}
                      </span>
                    </div>
                  </td>

                  {/* Status */}
                  <td>
                    <span className={getStatusBadgeClass(expense.status)}>
                      {expense.status}
                    </span>
                  </td>

                  {/* Receipt */}
                  <td>
                    {expense.receipt ? (
                      <button
                        className="btn btn-secondary"
                        style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}
                        onClick={() => setActiveReceipt(expense)}
                        title="View Receipt Image"
                        aria-label="View receipt"
                      >
                        <Eye size={12} style={{ marginRight: '4px' }} />
                        Preview
                      </button>
                    ) : (
                      <span className="receipt-placeholder">No receipt</span>
                    )}
                  </td>

                  {/* Actions */}
                  <td>
                    <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                      {/* Employee action: Submit Actuals for approved travel estimate */}
                      {user.role === 'employee' && isEstimate && expense.status === 'Approved' && !hasActualsSubmitted && (
                        <button
                          className="btn btn-primary"
                          style={{ padding: '0.35rem 0.75rem', fontSize: '0.75rem' }}
                          onClick={() => onSubmitActuals(expense)}
                        >
                          Submit Actuals
                        </button>
                      )}

                      {/* Admin workflows */}
                      {user.role === 'admin' && (
                        <>
                          {expense.status === 'Pending' && (
                            <>
                              <button
                                className="btn btn-success"
                                style={{ padding: '0.35rem 0.5rem', borderRadius: '4px' }}
                                onClick={() => onStatusChange(expense.id, 'Approved')}
                                title="Approve Request"
                                aria-label="Approve"
                              >
                                <Check size={14} />
                              </button>
                              <button
                                className="btn btn-danger"
                                style={{ padding: '0.35rem 0.5rem', borderRadius: '4px' }}
                                onClick={() => onStatusChange(expense.id, 'Rejected')}
                                title="Reject Request"
                                aria-label="Reject"
                              >
                                <X size={14} />
                              </button>
                            </>
                          )}

                          {expense.status === 'Approved' && (
                            <button
                              className="btn btn-primary"
                              style={{ padding: '0.35rem 0.75rem', fontSize: '0.75rem', backgroundColor: 'var(--color-reimbursed)' }}
                              onClick={() => onStatusChange(expense.id, 'Reimbursed')}
                            >
                              Mark Reimbursed
                            </button>
                          )}
                          
                          {expense.status === 'Reimbursed' && (
                            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                              Completed
                            </span>
                          )}
                          
                          {expense.status === 'Rejected' && (
                            <span style={{ fontSize: '0.75rem', color: 'var(--color-rejected)', fontStyle: 'italic' }}>
                              Declined
                            </span>
                          )}
                        </>
                      )}

                      {user.role === 'employee' && expense.status === 'Pending' && (
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                          Awaiting review
                        </span>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}

      {/* Lightbox Preview */}
      {activeReceipt && (
        <ReceiptModal
          receiptUrl={activeReceipt.receipt}
          description={activeReceipt.description}
          onClose={() => setActiveReceipt(null)}
        />
      )}
    </div>
  );
}
