import React, { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSessionStore } from '../store/sessionStore';
import { getStoredAccessToken } from '@/shared/lib/apiClient';
import { logoutRequest } from '../api/auth.api';
import { clearSession } from '../api/session';
import { toast } from '@/shared/stores/toastStore';

const ACTIVITY_EVENTS = ['mousedown', 'mousemove', 'keydown', 'scroll', 'touchstart', 'wheel'] as const;

/**
 * FR-1.7: configurable idle-session timeout. Reads `idleTimeoutMinutes` off
 * the current business (an admin setting under Settings -> Company Info ->
 * Security) and auto-logs the user out after that many minutes of no mouse/
 * keyboard/touch activity. A value of 0 (or the business not being loaded
 * yet) disables the timer entirely.
 */
export const IdleSessionMonitor: React.FC = () => {
  const navigate = useNavigate();
  const idleTimeoutMinutes = useSessionStore((s) => s.business?.idleTimeoutMinutes);
  const currentUser = useSessionStore((s) => s.currentUser);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!currentUser || !idleTimeoutMinutes || idleTimeoutMinutes <= 0) return undefined;

    const timeoutMs = idleTimeoutMinutes * 60 * 1000;

    const doLogout = async () => {
      if (getStoredAccessToken()) {
        await logoutRequest().catch(() => {});
      }
      clearSession();
      toast.error(`Signed out after ${idleTimeoutMinutes} minute${idleTimeoutMinutes === 1 ? '' : 's'} of inactivity.`);
      navigate('/login');
    };

    const resetTimer = () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(doLogout, timeoutMs);
    };

    resetTimer();
    ACTIVITY_EVENTS.forEach((evt) => window.addEventListener(evt, resetTimer, { passive: true }));

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      ACTIVITY_EVENTS.forEach((evt) => window.removeEventListener(evt, resetTimer));
    };
  }, [currentUser, idleTimeoutMinutes, navigate]);

  return null;
};

export default IdleSessionMonitor;
