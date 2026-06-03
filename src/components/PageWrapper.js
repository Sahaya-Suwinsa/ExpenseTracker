'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from './Navbar';

export default function PageWrapper({ children }) {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchSession = async () => {
    try {
      const res = await fetch('/api/auth/me');
      if (res.ok) {
        const data = await res.json();
        if (data.authenticated) {
          setUser(data.user);
          setLoading(false);
          return;
        }
      }
      router.push('/login');
    } catch (err) {
      console.error('Session check failed', err);
      router.push('/login');
    }
  };

  useEffect(() => {
    fetchSession();
  }, [router]);

  const handleLogout = () => {
    setUser(null);
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', flexDirection: 'column', gap: '1rem', backgroundColor: 'var(--bg-base)' }}>
        <div 
          style={{ 
            width: '40px', 
            height: '40px', 
            borderRadius: '50%', 
            border: '3px solid var(--border-color)', 
            borderTopColor: 'var(--primary)', 
            animation: 'spin 1s linear infinite' 
          }} 
        />
        <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Verifying credentials...</span>
        
        <style jsx global>{`
          @keyframes spin {
            to { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    );
  }

  return (
    <div className="app-container">
      <Navbar user={user} onLogout={handleLogout} />
      <main className="main-content">
        {/* Clone children or pass user as prop if it's a function child */}
        {typeof children === 'function' ? children({ user }) : children}
      </main>
    </div>
  );
}
