import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, CheckCircle2, AlertCircle, Rocket, Clock } from 'lucide-react';
import { useSessionStore } from '@/features/auth/store/sessionStore';
import type { Business } from '@/shared/types';
import type { SubscriptionMeta, SubscriptionStatus } from '../types';

function getDaysLeft(endDate?: string): number {
  if (!endDate) return 0;
  const diff = new Date(endDate).getTime() - Date.now();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
}

function resolveStatus(business: Business | null): SubscriptionMeta {
  if (!business) return { status: 'none' };

  if (business.subscription?.status === 'active') {
    return {
      status: 'active',
      endDate: business.subscription?.tillValid,
      daysLeft: getDaysLeft(business.subscription?.tillValid),
    };
  }

  const trial = business.trial;
  if (trial?.isTrialUsed) {
    const daysLeft = getDaysLeft(trial.endDate);
    return {
      status: daysLeft > 0 ? 'trial' : 'expired',
      trialEndDate: trial.endDate,
      daysLeft,
      isTrialUsed: true,
    };
  }

  return { status: 'none', isTrialUsed: false };
}

const STATUS_CONFIG: Record<SubscriptionStatus, { label: string; color: string; bg: string; icon: React.ReactNode; border: string }> = {
  active: {
    label: 'Active',
    color: 'text-emerald-700 dark:text-emerald-400',
    bg: 'bg-emerald-50 dark:bg-emerald-500/10',
    border: 'border-emerald-200 dark:border-emerald-500/20',
    icon: <CheckCircle2 className="h-5 w-5 text-emerald-500" />,
  },
  trial: {
    label: 'Trial Active',
    color: 'text-blue-700 dark:text-blue-400',
    bg: 'bg-blue-50 dark:bg-blue-500/10',
    border: 'border-blue-200 dark:border-blue-500/20',
    icon: <Rocket className="h-5 w-5 text-blue-500" />,
  },
  expired: {
    label: 'Expired',
    color: 'text-rose-700 dark:text-rose-400',
    bg: 'bg-rose-50 dark:bg-rose-500/10',
    border: 'border-rose-200 dark:border-rose-500/20',
    icon: <AlertCircle className="h-5 w-5 text-rose-500" />,
  },
  none: {
    label: 'No Subscription',
    color: 'text-gray-600 dark:text-gray-400',
    bg: 'bg-gray-50 dark:bg-gray-500/10',
    border: 'border-gray-200 dark:border-[var(--border)]',
    icon: <Clock className="h-5 w-5 text-gray-400" />,
  },
};

interface MySubscriptionProps {
  compact?: boolean;
}

export default function MySubscription({ compact = false }: MySubscriptionProps) {
  const business = useSessionStore((s) => s.business);
  const [meta, setMeta] = useState<SubscriptionMeta>({ status: 'none' });

  useEffect(() => {
    setMeta(resolveStatus(business));
  }, [business]);

  const cfg = STATUS_CONFIG[meta.status];

  if (compact) {
    return (
      <div className={`flex items-center gap-2 rounded-xl border px-3 py-2 ${cfg.bg} ${cfg.border}`}>
        {cfg.icon}
        <span className={`text-sm font-semibold ${cfg.color}`}>{cfg.label}</span>
        {meta.daysLeft !== undefined && meta.daysLeft > 0 && (
          <span className="text-xs text-gray-500 dark:text-gray-400">· {meta.daysLeft}d left</span>
        )}
      </div>
    );
  }

  return (
    <div className={`rounded-2xl border p-5 ${cfg.bg} ${cfg.border}`}>
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className={`rounded-xl p-2 ${cfg.bg} border ${cfg.border}`}>{cfg.icon}</div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">Subscription</p>
            <p className={`text-lg font-bold ${cfg.color}`}>{cfg.label}</p>
          </div>
        </div>

        <Link
          to="/plans"
          className="shrink-0 rounded-xl bg-gradient-to-r from-teal-600 to-emerald-500 px-4 py-2 text-sm font-semibold text-white shadow transition hover:opacity-90"
        >
          {meta.status === 'active' ? 'Manage Plan' : 'Upgrade Now'}
        </Link>
      </div>

      {(meta.endDate || meta.trialEndDate) && (
        <div className="mt-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
            <span className="flex items-center gap-1">
              <CalendarDays className="h-3.5 w-3.5" />
              {meta.status === 'trial' ? 'Trial ends' : 'Subscription ends'}
            </span>
            <span className="font-medium">
              {new Date(meta.endDate ?? meta.trialEndDate ?? '').toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })}
            </span>
          </div>

          {meta.daysLeft !== undefined && (
            <>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-white/10">
                <div
                  className={`h-full rounded-full bg-gradient-to-r ${
                    meta.status === 'active'
                      ? 'from-emerald-500 to-teal-400'
                      : meta.status === 'trial'
                      ? 'from-blue-500 to-indigo-400'
                      : 'from-rose-400 to-rose-300'
                  } transition-all duration-500`}
                  style={{ width: `${Math.min(100, (meta.daysLeft / 30) * 100)}%` }}
                />
              </div>
              <p className="text-right text-xs text-gray-500 dark:text-gray-400">
                {meta.daysLeft > 0 ? `${meta.daysLeft} day${meta.daysLeft !== 1 ? 's' : ''} remaining` : 'Expired'}
              </p>
            </>
          )}
        </div>
      )}

      {meta.status === 'none' && (
        <div className="mt-4 text-sm text-gray-500 dark:text-gray-400">
          {!meta.isTrialUsed ? (
            <span>You haven&apos;t used your free trial yet. Choose a plan below to get started.</span>
          ) : (
            <span>Your trial has been used. Choose a plan below to continue.</span>
          )}
        </div>
      )}
    </div>
  );
}
