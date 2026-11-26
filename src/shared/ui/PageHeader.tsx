import React from 'react';

export const PageHeader: React.FC<{
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}> = ({ title, subtitle, actions }) => (
  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
    <div className="min-w-0">
      <h1 className="text-xl sm:text-2xl font-bold text-slate-800 truncate">{title}</h1>
      {subtitle && <p className="text-xs sm:text-sm text-slate-500 mt-0.5">{subtitle}</p>}
    </div>
    {actions && <div className="flex items-center gap-2 w-full sm:w-auto sm:self-center flex-wrap">{actions}</div>}
  </div>
);

export default PageHeader;
