'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Sun, Moon, Bell, LogOut, ReceiptText, User } from 'lucide-react';
import NotificationCenter from './NotificationCenter';

export default function Navbar({ user, onLogout }) {
  const router = useRouter();
  const pathname = usePathname();
  const [theme, setTheme] = useState('light');
  const [showNotif, setShowNotif] = useState(false);
  const [notifCount, setNotifCount] = useState(0);
  const notifRef = useRef(null);

  // Initialize Theme
  useEffect(() => {
    const savedTheme = localStorage.getItem('theme') || 'light';
    setTheme(savedTheme);
    document.documentElement.setAttribute('data-theme', savedTheme);
  }, []);

  // Toggle Theme
  const toggleTheme = () => {
    const nextTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(nextTheme);
    localStorage.setItem('theme', nextTheme);
    document.documentElement.setAttribute('data-theme', nextTheme);
  };

  // Close notifications dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setShowNotif(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogoutClick = async () => {
    try {
      const res = await fetch('/api/auth/logout', { method: 'POST' });
      if (res.ok) {
        if (onLogout) onLogout();
        router.push('/login');
        router.refresh();
      }
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  if (!user) return null;

  return (
    <nav className="navbar">
      <div className="navbar-inner">
        <Link href="/dashboard" className="brand">
          <ReceiptText size={28} />
          <span>Antigravity Expenses</span>
        </Link>

        <div className="nav-links">
          <Link
            href="/dashboard"
            className={`nav-link ${pathname === '/dashboard' ? 'active' : ''}`}
          >
            Dashboard
          </Link>
          <Link
            href="/expenses"
            className={`nav-link ${pathname === '/expenses' && !pathname.includes('new') ? 'active' : ''}`}
          >
            All Expenses
          </Link>
          {user.role != "admin" ? (<Link
            href="/expenses/new"
            className={`nav-link ${pathname === '/expenses/new' ? 'active' : ''}`}
          >
            Submit Expense
          </Link>) : null}

        </div>

        <div className="user-profile">
          {/* Notifications bell */}
          <div className="notif-bell-container" ref={notifRef}>
            <button
              className="theme-switch"
              onClick={() => setShowNotif(!showNotif)}
              title="Notifications"
              aria-label="View notifications"
            >
              <Bell size={20} />
              {notifCount > 0 && <span className="notif-badge">{notifCount}</span>}
            </button>
            {showNotif && (
              <NotificationCenter
                onClose={() => setShowNotif(false)}
                setCount={setNotifCount}
              />
            )}
          </div>

          {/* Theme toggle */}
          <button
            className="theme-switch"
            onClick={toggleTheme}
            title={theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
            aria-label="Toggle dark mode"
          >
            {theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}
          </button>

          {/* User Meta Card */}
          <div className="user-info">
            <span className="user-name">{user.name}</span>
            <span className="user-role">{user.role}</span>
          </div>

          {/* Logout button */}
          <button
            className="btn btn-secondary btn-icon"
            onClick={handleLogoutClick}
            title="Logout"
            aria-label="Log out"
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </nav>
  );
}
