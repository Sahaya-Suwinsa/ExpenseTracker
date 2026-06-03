'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    async function checkAuth() {
      try {
        const res = await fetch('/api/auth/me');
        if (res.ok) {
          const data = await res.json();
          if (data.authenticated) {
            router.push('/dashboard');
            return;
          }
        }
        router.push('/login');
      } catch (err) {
        console.error('Session validation failed, routing to login', err);
        router.push('/login');
      }
    }
    checkAuth();
  }, [router]);

  return (
    <div style={{ display: 'flex', flex1: 1, alignItems: 'center', justifyContent: 'center', height: '100vh', flexDirection: 'column', gap: '1rem', backgroundColor: 'var(--bg-base)' }}>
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
      <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Redirecting to secure portal...</span>

      <style jsx global>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
