import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, Moon, Settings, Sun } from 'lucide-react';
import { useSessionStore } from '@/features/auth/store/sessionStore';
import { useThemeStore } from '../stores/themeStore';
import { getStoredAccessToken } from '../lib/apiClient';
import { logoutRequest } from '@/features/auth/api/auth.api';
import { clearSession } from '@/features/auth/api/session';
import { ROLE_LABELS } from '@/shared/types';

export const AccountDropdown: React.FC = () => {
  const navigate = useNavigate();
  const currentUser = useSessionStore((s) => s.currentUser);
  const theme = useThemeStore((s) => s.theme);
  const toggleTheme = useThemeStore((s) => s.toggleTheme);
  const [open, setOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    setLoggingOut(true);
    if (getStoredAccessToken()) {
      await logoutRequest().catch(() => {});
    }
    clearSession();
    setLoggingOut(false);
    navigate('/login');
  };

  const initials = (currentUser?.name || 'US').split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex h-9 items-center gap-2 rounded-lg border px-1 lg:px-1.5 transition-colors hover:bg-[var(--subtle)] shrink-0"
        style={{ borderColor: 'var(--border-soft)' }}
      >
        <div className="flex h-7 w-7 items-center justify-center rounded-md text-xs font-bold shrink-0" style={{ background: 'var(--indigo-tint2)', color: 'var(--indigo-600)' }}>
          {initials}
        </div>
        <div className="hidden lg:flex flex-col text-left max-w-[120px] min-w-0">
          <span className="text-xs font-semibold leading-tight truncate" style={{ color: 'var(--body)' }}>
            {currentUser?.name || 'User'}
          </span>
          <span className="text-[9px] uppercase tracking-widest font-bold truncate" style={{ color: 'var(--indigo-600)' }}>
            {currentUser ? ROLE_LABELS[currentUser.role] : ''}
          </span>
        </div>
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-56 max-w-[calc(100vw-1.5rem)] rounded-xl border shadow-xl overflow-hidden z-50 py-1.5" style={{ background: 'var(--surface)', borderColor: 'var(--border-soft)' }}>
          <div className="px-3.5 py-2 border-b" style={{ borderColor: 'var(--border-soft)' }}>
            <span className="block text-xs font-bold truncate" style={{ color: 'var(--body)' }}>{currentUser?.name}</span>
            <span className="block text-[10px] truncate" style={{ color: 'var(--faint)' }}>{currentUser?.email || currentUser?.phone}</span>
          </div>

          <button
            onClick={toggleTheme}
            className="flex w-full items-center gap-2 px-3.5 py-2 text-xs transition-colors hover:bg-[var(--subtle)]"
            style={{ color: 'var(--label)' }}
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" style={{ color: '#f59e0b' }} /> : <Moon className="h-4 w-4" />}
            {theme === 'dark' ? 'Light mode' : 'Dark mode'}
          </button>

          <button
            onClick={() => { setOpen(false); navigate('/settings'); }}
            className="flex w-full items-center gap-2 px-3.5 py-2 text-xs transition-colors hover:bg-[var(--subtle)]"
            style={{ color: 'var(--label)' }}
          >
            <Settings className="h-4 w-4" /> Account Settings
          </button>

          <button
            onClick={handleLogout}
            disabled={loggingOut}
            className="flex w-full items-center gap-2 px-3.5 py-2 text-xs border-t transition-colors hover:bg-red-500/10 disabled:opacity-50"
            style={{ color: '#e11d48', borderColor: 'var(--border-soft)' }}
          >
            <LogOut className="h-4 w-4" /> {loggingOut ? 'Signing out...' : 'Sign Out'}
          </button>
        </div>
      )}
    </div>
  );
};

export default AccountDropdown;
