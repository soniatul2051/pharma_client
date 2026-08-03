import React from 'react';

export type BadgeTone = 'indigo' | 'emerald' | 'amber' | 'rose' | 'slate' | 'sky' | 'purple';

const TONE_CLASSES: Record<BadgeTone, string> = {
  indigo: 'bg-indigo-50 text-indigo-700 border-indigo-100',
  emerald: 'bg-emerald-50 text-emerald-700 border-emerald-100',
  amber: 'bg-amber-50 text-amber-700 border-amber-100',
  rose: 'bg-rose-50 text-rose-600 border-rose-100',
  slate: 'bg-slate-100 text-slate-600 border-slate-200',
  sky: 'bg-sky-50 text-sky-700 border-sky-100',
  purple: 'bg-purple-50 text-purple-700 border-purple-100',
};

export const Badge: React.FC<{ tone?: BadgeTone; children: React.ReactNode; className?: string }> = ({
  tone = 'slate',
  children,
  className = '',
}) => (
  <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold border ${TONE_CLASSES[tone]} ${className}`}>
    {children}
  </span>
);

/** Maps a lowercase/snake status string to a reasonable tone — covers the
 *  common statuses across invoices, orders, tickets, claims, transfers, etc. */
export const statusTone = (status: string): BadgeTone => {
  const s = status.toLowerCase();
  if (['paid', 'active', 'approved', 'delivered', 'received', 'resolved', 'completed', 'sent'].includes(s)) return 'emerald';
  if (['partial', 'pending', 'requested', 'dispatched', 'submitted', 'packed', 'open', 'in_progress'].includes(s)) return 'amber';
  if (['unpaid', 'overdue', 'rejected', 'cancelled', 'failed', 'inactive'].includes(s)) return 'rose';
  return 'slate';
};

export const StatusBadge: React.FC<{ status: string; className?: string }> = ({ status, className }) => (
  <Badge tone={statusTone(status)} className={className}>
    {status.replace(/_/g, ' ')}
  </Badge>
);

export default Badge;
