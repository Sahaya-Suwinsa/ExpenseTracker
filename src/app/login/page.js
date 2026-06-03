'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ReceiptText, Lock, Mail, AlertCircle } from 'lucide-react';

export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Check if already logged in
  useEffect(() => {
    async function checkAuth() {
      try {
        const res = await fetch('/api/auth/me');
        if (res.ok) {
          const data = await res.json();
          if (data.authenticated) {
            router.push('/dashboard');
          }
        }
      } catch (err) {
        console.error(err);
      }
    }
    checkAuth();
  }, [router]);

  const handleLogin = async (e, customCredentials = null) => {
    if (e) e.preventDefault();
    setLoading(true);
    setError('');

    const targetEmail = customCredentials ? customCredentials.email : email;
    const targetPassword = customCredentials ? customCredentials.password : password;

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: targetEmail, password: targetPassword })
      });

      const data = await res.json();
      if (res.ok && data.success) {
        router.push('/dashboard');
        router.refresh();
      } else {
        setError(data.error || 'Authentication failed. Please verify your credentials.');
      }
    } catch (err) {
      setError('Connection error. Please check if your server is running.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const triggerQuickLogin = (role) => {
    if (role === 'admin') {
      handleLogin(null, { email: 'admin@company.com', password: 'admin123' });
    } else if (role === 'employee1') {
      handleLogin(null, { email: 'employee@company.com', password: 'employee123' });
    } else if (role === 'employee2') {
      handleLogin(null, { email: 'employee2@company.com', password: 'employee123' });
    }
  };

  return (
    <div className="login-container">
      <div className="card login-card">
        <div className="login-logo">
          <ReceiptText size={32} style={{ color: 'var(--primary)' }} />
          <span>Antigravity Expenses</span>
        </div>

        <h2 style={{ textAlign: 'center', marginBottom: '0.5rem' }}>Portal Sign In</h2>
        <p style={{ textAlign: 'center', fontSize: '0.85rem', marginBottom: '2rem' }}>
          Access your employee dashboard or review expense listings.
        </p>

        {error && (
          <div 
            style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '0.5rem', 
              backgroundColor: 'var(--color-rejected-bg)', 
              color: 'var(--color-rejected)', 
              padding: '0.75rem', 
              borderRadius: 'var(--radius-sm)', 
              fontSize: '0.825rem', 
              marginBottom: '1.25rem',
              border: '1px solid hsl(350, 40%, 80%)'
            }}
          >
            <AlertCircle size={16} style={{ flexShrink: 0 }} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={(e) => handleLogin(e)}>
          <div className="form-group">
            <label htmlFor="email-input">Email Address</label>
            <div style={{ position: 'relative' }}>
              <Mail 
                size={16} 
                style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} 
              />
              <input
                id="email-input"
                type="email"
                required
                placeholder="you@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={{ paddingLeft: '38px' }}
              />
            </div>
          </div>

          <div className="form-group" style={{ marginBottom: '1.75rem' }}>
            <label htmlFor="password-input">Password</label>
            <div style={{ position: 'relative' }}>
              <Lock 
                size={16} 
                style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} 
              />
              <input
                id="password-input"
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{ paddingLeft: '38px' }}
              />
            </div>
          </div>

          <button 
            type="submit" 
            className="btn btn-primary" 
            style={{ width: '100%', padding: '0.8rem' }}
            disabled={loading}
          >
            {loading ? 'Authenticating...' : 'Sign In'}
          </button>
        </form>

        <div className="login-quick-links">
          <div className="login-quick-title">Quick Demo Login</div>
          
          <div className="login-quick-grid" style={{ gridTemplateColumns: '1fr', gap: '0.5rem', marginBottom: '0.5rem' }}>
            <button 
              type="button" 
              className="btn btn-secondary login-quick-btn" 
              onClick={() => triggerQuickLogin('admin')}
              style={{ justifyContent: 'flex-start' }}
            >
              💼 HR / Admin (Sarah Connor)
            </button>
          </div>

          <div className="login-quick-grid">
            <button 
              type="button" 
              className="btn btn-secondary login-quick-btn" 
              onClick={() => triggerQuickLogin('employee1')}
            >
              🙋‍♀️ Jane Smith
            </button>
            <button 
              type="button" 
              className="btn btn-secondary login-quick-btn" 
              onClick={() => triggerQuickLogin('employee2')}
            >
              🙋‍♂️ Bob Miller
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
