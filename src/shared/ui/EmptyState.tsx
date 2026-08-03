import React from 'react';
import { Inbox } from 'lucide-react';

export const EmptyState: React.FC<{
  icon?: React.ComponentType<{ className?: string }>;
  title: string;
  message?: string;
  action?: React.ReactNode;
}> = ({ icon: Icon = Inbox, title, message, action }) => (
  <div className="flex flex-col items-center justify-center text-center py-6">
    <div className="h-11 w-11 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center mb-3">
      <Icon className="h-5 w-5" />
    </div>
    <p className="text-sm font-semibold text-slate-600">{title}</p>
    {message && <p className="text-xs text-slate-400 mt-1 max-w-xs">{message}</p>}
    {action && <div className="mt-3">{action}</div>}
  </div>
);

export default EmptyState;
