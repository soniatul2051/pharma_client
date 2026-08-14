import { motion } from 'framer-motion';
import { Check, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Plan, SupportLevel } from '../types';

const ACCENTS = [
  { gradient: 'from-emerald-500 to-teal-500', text: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-50 dark:bg-emerald-500/10' },
  { gradient: 'from-blue-600 to-indigo-500', text: 'text-blue-600 dark:text-blue-400', bg: 'bg-blue-50 dark:bg-blue-500/10' },
  { gradient: 'from-violet-600 to-purple-500', text: 'text-violet-600 dark:text-violet-400', bg: 'bg-violet-50 dark:bg-violet-500/10' },
];

const SUPPORT_CONFIG: Record<SupportLevel, { label: string; bg: string; text: string }> = {
  basic: { label: 'Basic Support', bg: 'bg-gray-100 dark:bg-white/10', text: 'text-gray-600 dark:text-gray-300' },
  priority: { label: 'Priority Support', bg: 'bg-blue-100 dark:bg-blue-500/15', text: 'text-blue-700 dark:text-blue-300' },
  dedicated: { label: 'Dedicated Support', bg: 'bg-violet-100 dark:bg-violet-500/15', text: 'text-violet-700 dark:text-violet-300' },
};

function formatDuration(days: number): string {
  if (days % 365 === 0) return `${days / 365} yr`;
  if (days % 30 === 0) return `${days / 30} mo`;
  return `${days} days`;
}

function formatLimit(value: number): string {
  return value === -1 ? 'Unlimited' : value.toLocaleString('en-IN');
}

interface PlanCardProps {
  plan: Plan;
  isCurrentPlan?: boolean;
  isOwner?: boolean;
  accentIndex?: number;
}

export default function PlanCard({ plan, isCurrentPlan = false, isOwner = true, accentIndex = 0 }: PlanCardProps) {
  const accent = ACCENTS[accentIndex % ACCENTS.length];
  const support = SUPPORT_CONFIG[plan.features?.supportLevel ?? 'basic'];
  const limits = plan.features?.limits ?? [];
  const enabledModules = plan.features?.modules?.filter((m) => m.enabled) ?? [];
  const disabledModules = plan.features?.modules?.filter((m) => !m.enabled) ?? [];

  return (
    <motion.div
      whileHover={{ y: -6, scale: 1.01 }}
      transition={{ type: 'spring', stiffness: 300, damping: 20 }}
      className={`relative flex flex-col rounded-3xl border bg-white dark:bg-[var(--card)] shadow-md transition-all duration-300 ${
        isCurrentPlan
          ? 'ring-2 ring-emerald-500 dark:ring-emerald-500 shadow-xl shadow-emerald-100 dark:shadow-none border-transparent'
          : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
      }`}
    >
      {isCurrentPlan && (
        <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 px-4 py-1 text-center text-xs font-black text-white uppercase tracking-wider shadow-md whitespace-nowrap">
          ✓ Active Plan
        </div>
      )}

      <div className={`flex flex-1 flex-col p-8 ${isCurrentPlan ? 'pt-8' : ''}`}>
        <div className="mb-4 flex items-center justify-between gap-2">
          <h3 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">{plan.name}</h3>
          <span className={`shrink-0 rounded-full px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider ${support.bg} ${support.text}`}>
            {support.label}
          </span>
        </div>

        <div className="mb-6 border-b border-slate-100 pb-5 dark:border-slate-800">
          <div className="flex items-end gap-1.5">
            <span className="text-4xl font-black text-slate-900 dark:text-white tracking-tight">
              ₹{plan.price.toLocaleString('en-IN')}
            </span>
            <span className="mb-1 text-sm font-semibold text-slate-500 dark:text-slate-400">/ {formatDuration(plan.durationDays)}</span>
          </div>
        </div>

        {isOwner ? (
          isCurrentPlan ? (
            <div className="mb-6 flex items-center justify-center gap-1.5 rounded-2xl border border-emerald-200 bg-emerald-50/50 py-3 text-sm font-bold text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-400">
              <span className="flex h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Active Subscription
            </div>
          ) : (
            <Link
              to={`/plans/${plan._id}/checkout`}
              className={`mb-6 block w-full rounded-2xl bg-gradient-to-r ${accent.gradient} py-3 text-center text-sm font-bold text-white shadow-md transition-all hover:shadow-lg hover:opacity-95 active:scale-[0.99]`}
            >
              Get Started with {plan.name}
            </Link>
          )
        ) : (
          <div className="mb-6 rounded-2xl border border-slate-200 dark:border-slate-800 py-3 text-center text-sm font-semibold text-slate-400 dark:text-slate-500 font-medium">
            Owner account action required
          </div>
        )}

        {limits.length > 0 && (
          <div className="mb-6 border-b border-slate-100 pb-5 dark:border-slate-800">
            <p className="mb-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Usage Limits</p>
            <ul className="space-y-2.5">
              {limits.map((limit) => (
                <li key={limit.key} className="flex items-center justify-between text-sm">
                  <span className="text-slate-600 dark:text-slate-400 font-medium">{limit.label}</span>
                  <span className={`font-bold ${limit.value === -1 ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-900 dark:text-white'}`}>
                    {formatLimit(limit.value)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {(enabledModules.length > 0 || disabledModules.length > 0) && (
          <div className="flex-1">
            <p className="mb-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Included Features</p>
            <ul className="space-y-3">
              {enabledModules.map((mod) => (
                <li key={mod.key} className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-300 font-medium">
                  <span className={`flex h-4 w-4 mt-0.5 shrink-0 items-center justify-center rounded-full ${accent.bg}`}>
                    <Check className={`h-3 w-3 ${accent.text}`} />
                  </span>
                  <span className="text-pretty">{mod.label}</span>
                </li>
              ))}
              {disabledModules.map((mod) => (
                <li key={mod.key} className="flex items-start gap-2.5 text-sm text-slate-400 dark:text-slate-500 font-medium">
                  <span className="flex h-4 w-4 mt-0.5 shrink-0 items-center justify-center rounded-full bg-slate-50 dark:bg-slate-800">
                    <X className="h-3 w-3 text-slate-400 dark:text-slate-500" />
                  </span>
                  <span className="text-pretty">{mod.label}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </motion.div>
  );
}
