import React, { useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { Bell } from 'lucide-react';
import { Tooltip } from '../ui/Tooltip';
import { listMyNotifications, markNotificationRead } from '@/features/notifications/api/notification.api';
import { useIsFeatureEnabled } from '@/features/auth/store/sessionStore';

const timeAgo = (iso: string) => {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
};

export const NotificationDropdown: React.FC = () => {
  const enabled = useIsFeatureEnabled('notifications');
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();

  const { data: notifications = [] } = useQuery({
    queryKey: ['notifications', 'mine'],
    queryFn: () => listMyNotifications(),
    refetchInterval: 60_000,
    enabled,
  });

  const markRead = useMutation({
    mutationFn: markNotificationRead,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications', 'mine'] }),
  });

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (!enabled) return null;

  const unread = notifications.filter((n) => !n.isRead);

  return (
    <div className="relative" ref={ref}>
      <Tooltip label="Notifications" side="bottom" disabled={open}>
        <button
          onClick={() => setOpen((o) => !o)}
          className="relative flex h-9 w-9 items-center justify-center rounded-lg border transition-colors hover:bg-[var(--subtle)]"
          style={{ borderColor: 'var(--border-soft)', color: 'var(--secondary)' }}
        >
          <Bell className="h-5 w-5" />
          {unread.length > 0 && <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full" style={{ background: 'var(--notif-dot)', boxShadow: '0 0 0 2px var(--surface)' }} />}
        </button>
      </Tooltip>

      {open && (
        <div className="fixed left-3 right-3 top-[60px] sm:absolute sm:left-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-80 rounded-xl border shadow-xl overflow-hidden z-50" style={{ background: 'var(--surface)', borderColor: 'var(--border-soft)' }}>
          <div className="flex items-center justify-between px-3.5 py-3 border-b" style={{ background: 'var(--subtle)', borderColor: 'var(--border-soft)' }}>
            <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--muted-text)' }}>
              Notifications
            </span>
          </div>
          <div className="divide-y max-h-72 overflow-y-auto" style={{ borderColor: 'var(--border-faint)' }}>
            {notifications.length === 0 && (
              <p className="p-4 text-xs text-center" style={{ color: 'var(--faint)' }}>You're all caught up.</p>
            )}
            {notifications.map((n) => (
              <button
                key={n._id}
                onClick={() => !n.isRead && markRead.mutate(n._id)}
                className="w-full text-left p-3 text-xs leading-normal hover:bg-[var(--subtle)] transition-colors"
                style={{ background: !n.isRead ? 'var(--indigo-tint)' : 'transparent' }}
              >
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <p style={{ fontWeight: 600, color: !n.isRead ? 'var(--body)' : 'var(--muted-text)' }}>{n.title}</p>
                    <p className="mt-0.5" style={{ color: 'var(--muted-text)' }}>{n.message}</p>
                  </div>
                  {!n.isRead && <span className="h-1.5 w-1.5 rounded-full shrink-0 mt-1" style={{ background: 'var(--indigo-600)' }} />}
                </div>
                <span className="block mt-1 font-mono" style={{ fontSize: 10, color: 'var(--faint)' }}>{timeAgo(n.createdAt)}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationDropdown;
