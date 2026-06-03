'use client';

import { useState, useEffect, useRef, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import PageWrapper from '@/components/PageWrapper';
import { Save, ArrowLeft, Upload, FileCheck, RefreshCw, HelpCircle, Sparkles } from 'lucide-react';
import Link from 'next/link';

function NewExpenseContent({ user }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const estimateId = searchParams.get('estimateId');

  // Core Form Fields
  const [category, setCategory] = useState('Petty Cash'); // 'Petty Cash' or 'Travel'
  const [expenseType, setExpenseType] = useState('Food'); // 'Food', 'Local Travel', 'Train/Flight', 'Hotel', 'Miscellaneous'
  const [date, setDate] = useState(new Date().toISOString().substring(0, 10));
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [paymentMode, setPaymentMode] = useState('UPI'); // 'Cash', 'UPI', 'Card'
  const [receiptBase64, setReceiptBase64] = useState(null);

  // Travel Specific Fields
  const [clientName, setClientName] = useState('');
  const [purpose, setPurpose] = useState('');
  const [fromLocation, setFromLocation] = useState('');
  const [toLocation, setToLocation] = useState('');
  const [estimatedAmount, setEstimatedAmount] = useState('');
  const [isEstimate, setIsEstimate] = useState(true);

  // UI Status
  const [loadingEstimate, setLoadingEstimate] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef(null);

  // Load estimate details if estimateId is present (Submitting actuals for approved travel)
  useEffect(() => {
    if (estimateId) {
      setLoadingEstimate(true);
      setCategory('Travel');
      setIsEstimate(false);

      fetch(`/api/expenses/${estimateId}`)
        .then(res => {
          if (!res.ok) throw new Error('Estimate not found');
          return res.json();
        })
        .then(data => {
          if (data.success && data.expense) {
            const ext = data.expense;
            setExpenseType(ext.expenseType);
            setDescription(`Actual expenses for trip: ${ext.description}`);
            if (ext.travelDetails) {
              setClientName(ext.travelDetails.clientName || '');
              setPurpose(ext.travelDetails.purpose || '');
              setFromLocation(ext.travelDetails.fromLocation || '');
              setToLocation(ext.travelDetails.toLocation || '');
              setEstimatedAmount(ext.travelDetails.estimatedAmount || '');
            }
          }
        })
        .catch(err => {
          console.error(err);
          setError('Failed to retrieve the approved travel request. You can still enter details manually.');
        })
        .finally(() => {
          setLoadingEstimate(false);
        });
    }
  }, [estimateId]);

  // Adjust expense type recommendations based on category
  useEffect(() => {
    if (category === 'Petty Cash') {
      setIsEstimate(false);
    } else {
      if (!estimateId) {
        setIsEstimate(true);
      }
    }
  }, [category, estimateId]);

  // File Upload Handlers (Convert to base64)
  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const processFile = (file) => {
    if (!file.type.startsWith('image/')) {
      setError('Please upload an image file (PNG, JPG, JPEG, SVG).');
      return;
    }
    
    // Max size 5MB
    if (file.size > 5 * 1024 * 1024) {
      setError('Receipt image is too large. Max size limit is 5MB.');
      return;
    }

    setError('');
    const reader = new FileReader();
    reader.onloadend = () => {
      setReceiptBase64(reader.result);
    };
    reader.onerror = () => {
      setError('Error reading file. Please try another receipt image.');
    };
    reader.readAsDataURL(file);
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const removeReceipt = () => {
    setReceiptBase64(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Submit Handler
  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setSuccess(false);

    // Validate fields
    if (!amount || parseFloat(amount) <= 0) {
      setError('Please provide a positive amount.');
      setSubmitting(false);
      return;
    }

    const payload = {
      category,
      expenseType,
      date,
      amount: parseFloat(amount),
      description,
      paymentMode,
      receipt: receiptBase64
    };

    if (category === 'Travel') {
      payload.travelDetails = {
        clientName,
        purpose,
        fromLocation,
        toLocation,
        estimatedAmount: isEstimate ? parseFloat(amount) : parseFloat(estimatedAmount),
        isEstimate: isEstimate,
        estimateId: estimateId || null
      };

      if (!clientName || !purpose || !fromLocation || !toLocation) {
        setError('Please complete all Travel Route & Meeting details.');
        setSubmitting(false);
        return;
      }
    }

    try {
      const res = await fetch('/api/expenses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setSuccess(true);
        // Play subtle sound/celebration or confettis client-side if loaded
        setTimeout(() => {
          router.push('/expenses');
        }, 1500);
      } else {
        setError(data.error || 'Failed to submit expense entry.');
      }
    } catch (err) {
      console.error(err);
      setError('Network error. Failed to save claim.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
        <Link href="/dashboard" className="btn btn-secondary btn-icon" title="Back to dashboard" aria-label="Go back">
          <ArrowLeft size={16} />
        </Link>
        <h1 style={{ margin: 0 }}>
          {estimateId ? 'Submit Actual Travel Expenses' : 'New Expense Reimbursement Claim'}
        </h1>
      </div>

      {loadingEstimate ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem 0' }}>
          <div style={{ width: '30px', height: '30px', borderRadius: '50%', border: '2px solid var(--border-color)', borderTopColor: 'var(--primary)', animation: 'spin 1s linear infinite' }} />
        </div>
      ) : (
        <div className="card">
          {error && (
            <div style={{ backgroundColor: 'var(--color-rejected-bg)', color: 'var(--color-rejected)', padding: '1rem', borderRadius: 'var(--radius-sm)', fontSize: '0.875rem', marginBottom: '1.5rem', border: '1px solid hsl(350, 40%, 80%)' }}>
              {error}
            </div>
          )}

          {success && (
            <div style={{ backgroundColor: 'var(--color-approved-bg)', color: 'var(--color-approved)', padding: '1rem', borderRadius: 'var(--radius-sm)', fontSize: '0.875rem', marginBottom: '1.5rem', border: '1px solid hsl(142, 40%, 80%)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <FileCheck size={18} />
              <span>Claim submitted successfully! Redirecting to expense logs...</span>
            </div>
          )}

          <form onSubmit={handleSubmit} onDragEnter={handleDrag}>
            {/* Form Category Switcher (hidden if prefilled with estimateId) */}
            {!estimateId && (
              <div className="form-group">
                <label>Expense Category</label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginTop: '0.25rem' }}>
                  <button
                    type="button"
                    className={`btn ${category === 'Petty Cash' ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => setCategory('Petty Cash')}
                    style={{ padding: '0.8rem' }}
                  >
                    ☕ Petty Cash Expense
                  </button>
                  <button
                    type="button"
                    className={`btn ${category === 'Travel' ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => setCategory('Travel')}
                    style={{ padding: '0.8rem' }}
                  >
                    ✈️ Travel Expense
                  </button>
                </div>
              </div>
            )}

            {/* Travel Specific Alerts */}
            {category === 'Travel' && (
              <div style={{ backgroundColor: 'var(--primary-light)', padding: '1rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--primary)', marginBottom: '1.5rem', fontSize: '0.85rem' }}>
                {isEstimate ? (
                  <div>
                    <strong>📋 Submitting a Travel Estimate Request</strong><br />
                    Employees planning client visits must submit estimations and obtain approval from managers before final bookings.
                  </div>
                ) : (
                  <div>
                    <strong>⚡ Completing Approved Travel Expense</strong><br />
                    Please input the actual costs incurred. The system will perform a side-by-side cost variance analysis.
                  </div>
                )}
              </div>
            )}

            {/* General Fields Row */}
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="employee-name">Employee Name</label>
                <input
                  id="employee-name"
                  type="text"
                  readOnly
                  disabled
                  value={user.name}
                  style={{ backgroundColor: 'var(--primary-light)', color: 'var(--text-main)', cursor: 'not-allowed' }}
                />
              </div>

              <div className="form-group">
                <label htmlFor="expense-type">Expense Type</label>
                <select
                  id="expense-type"
                  value={expenseType}
                  onChange={(e) => setExpenseType(e.target.value)}
                >
                  <option value="Food">Food / Dining</option>
                  <option value="Local Travel">Local Travel (Cab/Auto/Metro)</option>
                  <option value="Train/Flight">Train / Flight Booking</option>
                  <option value="Hotel">Hotel / Stay</option>
                  <option value="Miscellaneous">Miscellaneous</option>
                </select>
              </div>
            </div>

            {/* Date, Amount, Payment Mode Row */}
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="expense-date">Date of Expense</label>
                <input
                  id="expense-date"
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label htmlFor="expense-amount">
                  {category === 'Travel' && isEstimate ? 'Estimated Amount ($)' : 'Actual Amount ($)'}
                </label>
                <input
                  id="expense-amount"
                  type="number"
                  step="0.01"
                  required
                  min="0.01"
                  placeholder="0.00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label htmlFor="payment-mode">Payment Mode</label>
                <select
                  id="payment-mode"
                  value={paymentMode}
                  onChange={(e) => setPaymentMode(e.target.value)}
                >
                  <option value="UPI">UPI</option>
                  <option value="Card">Credit/Debit Card</option>
                  <option value="Cash">Cash</option>
                </select>
              </div>
            </div>

            {/* Travel Specific Fields */}
            {category === 'Travel' && (
              <div style={{ border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)', padding: '1.25rem', marginTop: '0.5rem', marginBottom: '1.5rem', backgroundColor: 'var(--bg-surface)' }}>
                <h4 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
                  <Sparkles size={16} style={{ color: 'var(--primary)' }} />
                  Route & Client Details
                </h4>
                
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="client-name">Client / Vendor Name</label>
                    <input
                      id="client-name"
                      type="text"
                      required
                      disabled={!isEstimate} // Keep read-only if filling from approved estimate
                      placeholder="e.g. Acme Corp"
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="visit-purpose">Purpose of Visit</label>
                    <input
                      id="visit-purpose"
                      type="text"
                      required
                      disabled={!isEstimate}
                      placeholder="e.g. Project onboarding"
                      value={purpose}
                      onChange={(e) => setPurpose(e.target.value)}
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="from-location">Travel From Location</label>
                    <input
                      id="from-location"
                      type="text"
                      required
                      disabled={!isEstimate}
                      placeholder="City or Airport"
                      value={fromLocation}
                      onChange={(e) => setFromLocation(e.target.value)}
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="to-location">Travel To Location</label>
                    <input
                      id="to-location"
                      type="text"
                      required
                      disabled={!isEstimate}
                      placeholder="Destination City"
                      value={toLocation}
                      onChange={(e) => setToLocation(e.target.value)}
                    />
                  </div>
                </div>

                {!isEstimate && (
                  <div className="comparison-container">
                    <span style={{ fontSize: '0.85rem', fontWeight: '600' }}>Variance Analysis</span>
                    <div className="comparison-grid">
                      <div className="comparison-metric">
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Estimated Cost</span>
                        <span className="comparison-val">${parseFloat(estimatedAmount || 0).toFixed(2)}</span>
                      </div>
                      <div className="comparison-metric">
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Actual Cost entered</span>
                        <span className="comparison-val">${parseFloat(amount || 0).toFixed(2)}</span>
                      </div>
                    </div>

                    {amount && estimatedAmount && (
                      <div className={`comparison-alert ${parseFloat(amount) > parseFloat(estimatedAmount) ? 'over' : 'under'}`}>
                        {parseFloat(amount) > parseFloat(estimatedAmount) ? (
                          <span>⚠️ Warning: Expenses exceed estimate by ${Math.abs(parseFloat(amount) - parseFloat(estimatedAmount)).toFixed(2)}</span>
                        ) : (
                          <span>✓ Within budget limits (Saved ${Math.abs(parseFloat(amount) - parseFloat(estimatedAmount)).toFixed(2)})</span>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Description Field */}
            <div className="form-group">
              <label htmlFor="expense-desc">Description / Purpose</label>
              <textarea
                id="expense-desc"
                rows="3"
                required
                placeholder="Describe details, meeting context, items purchased, etc."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            {/* Receipt File Upload */}
            <div className="form-group" style={{ marginBottom: '2rem' }}>
              <label>Bill / Invoice Receipt Upload</label>
              
              <div 
                className="file-dropzone"
                onDragEnter={handleDrag}
                onDragOver={handleDrag}
                onDragLeave={handleDrag}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                style={{
                  borderColor: dragActive ? 'var(--primary)' : 'var(--border-color)',
                  backgroundColor: dragActive ? 'var(--primary-light)' : 'var(--bg-surface)'
                }}
              >
                <input 
                  type="file" 
                  ref={fileInputRef}
                  style={{ display: 'none' }} 
                  onChange={handleFileChange}
                  accept="image/*"
                />

                {receiptBase64 ? (
                  <div className="file-dropzone-preview" onClick={(e) => e.stopPropagation()}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={receiptBase64} alt="Receipt Preview" />
                    <div style={{ textAlign: 'left' }}>
                      <span style={{ fontSize: '0.85rem', fontWeight: '600', color: 'var(--color-approved)' }}>✓ Invoice receipt loaded</span>
                      <p style={{ fontSize: '0.75rem', margin: 0 }}>Click change or drag a replacement</p>
                    </div>
                    <button 
                      type="button" 
                      className="btn btn-danger" 
                      style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem', marginLeft: 'auto' }}
                      onClick={removeReceipt}
                    >
                      Delete
                    </button>
                  </div>
                ) : (
                  <div>
                    <Upload size={28} style={{ color: 'var(--text-muted)', marginBottom: '0.5rem' }} />
                    <p style={{ fontSize: '0.85rem', fontWeight: '500', margin: 0 }}>
                      Drag and drop your invoice receipt image here, or <span style={{ color: 'var(--primary)', fontWeight: '600' }}>browse files</span>
                    </p>
                    <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Supports JPG, PNG, WEBP, SVG (Max 5MB)</span>
                  </div>
                )}
              </div>
            </div>

            {/* Form Actions */}
            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
              <Link href="/dashboard" className="btn btn-secondary">
                Cancel
              </Link>
              <button 
                type="submit" 
                className="btn btn-primary" 
                disabled={submitting || success}
                style={{ minWidth: '150px' }}
              >
                {submitting ? (
                  <>
                    <RefreshCw className="spin" size={16} />
                    Submitting...
                  </>
                ) : (
                  <>
                    <Save size={16} />
                    Submit Claim
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      <style jsx global>{`
        .spin {
          animation: spin 1.2s linear infinite;
        }
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}

export default function NewExpense() {
  return (
    <PageWrapper>
      {({ user }) => (
        <Suspense fallback={
          <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem 0' }}>
            <div style={{ width: '30px', height: '30px', borderRadius: '50%', border: '2px solid var(--border-color)', borderTopColor: 'var(--primary)', animation: 'spin 1s linear infinite' }} />
          </div>
        }>
          <NewExpenseContent user={user} />
        </Suspense>
      )}
    </PageWrapper>
  );
}
