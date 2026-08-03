import React from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';

// ── Sparkline (smoothed area chart used inside KPI cards) ─────────────────────
export const Sparkline: React.FC<{ values: number[]; color: string; width?: number; height?: number }> = ({
  values, color, width = 80, height = 32
}) => {
  if (!values || values.length < 2) return null;
  const pad = 2;
  const n = values.length;
  const max = Math.max(...values);
  const min = Math.min(...values);
  const range = (max - min) || 1;
  const pts = values.map((v, i) => ({
    x: pad + (i / (n - 1)) * (width - 2 * pad),
    y: height - pad - ((v - min) / range) * (height - 2 * pad),
  }));
  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 1; i < n; i++) {
    const cx = (pts[i - 1].x + pts[i].x) / 2;
    const cy = (pts[i - 1].y + pts[i].y) / 2;
    d += ` Q ${pts[i - 1].x.toFixed(1)} ${pts[i - 1].y.toFixed(1)} ${cx.toFixed(1)} ${cy.toFixed(1)}`;
  }
  d += ` L ${pts[n - 1].x.toFixed(1)} ${pts[n - 1].y.toFixed(1)}`;
  const area = `${d} L ${pts[n - 1].x.toFixed(1)} ${height} L ${pts[0].x.toFixed(1)} ${height} Z`;
  const gid = `spark-${color.replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="block shrink-0">
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity={0.28} />
          <stop offset="100%" stopColor={color} stopOpacity={0} />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${gid})`} />
      <path d={d} fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
};

// ── KPI Card (gradient hero variant + white variant) ─────────────────────────
export const KpiCard: React.FC<{
  icon: React.ComponentType<{ className?: string }>;
  gradient?: boolean;
  chipClass?: string;
  value: string;
  label: string;
  sub: string;
  spark?: number[];
  sparkColor?: string;
  trendUp?: boolean;
  showTrend?: boolean;
}> = ({ icon: Icon, gradient, chipClass = 'bg-indigo-50 text-indigo-600', value, label, sub, spark, sparkColor = '#4F46E5', trendUp = true, showTrend = false }) => (
  <div
    className={`rounded-2xl p-[18px] flex flex-col gap-3 transition-shadow ${
      gradient
        ? 'bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-lg shadow-indigo-500/30'
        : 'bg-white border border-slate-200 shadow-sm hover:shadow-md'
    }`}
  >
    <div className="flex items-start justify-between">
      <div className={`h-[42px] w-[42px] rounded-xl flex items-center justify-center shrink-0 ${gradient ? 'bg-white/20 text-white' : chipClass}`}>
        <Icon className="h-5 w-5" />
      </div>
      {showTrend && (
        <span
          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold ${
            gradient ? 'bg-white/20 text-white' : trendUp ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-600'
          }`}
        >
          {trendUp ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
          {trendUp ? 'up' : 'dn'}
        </span>
      )}
    </div>
    <div>
      <div className={`text-[26px] font-extrabold tracking-tight leading-none ${gradient ? 'text-white' : 'text-slate-800'}`}>{value}</div>
      <div className={`text-xs font-semibold mt-1.5 ${gradient ? 'text-white/85' : 'text-slate-400'}`}>{label}</div>
    </div>
    <div className="flex items-end justify-between gap-2">
      <span className={`text-[11px] truncate ${gradient ? 'text-white/70' : 'text-slate-400'}`}>{sub}</span>
      {spark && <Sparkline values={spark} color={gradient ? '#ffffff' : sparkColor} />}
    </div>
  </div>
);

export default KpiCard;
