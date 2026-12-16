import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { History } from 'lucide-react';
import { PageHeader } from '@/shared/ui/PageHeader';
import { FormField, Input, Select } from '@/shared/ui/Field';
import { Button } from '@/shared/ui/Button';
import { Badge, type BadgeTone } from '@/shared/ui/Badge';
import { EmptyState } from '@/shared/ui/EmptyState';
import * as activityApi from '../api/activityLog.api';
import type { ActivityLogEntry } from '../api/activityLog.api';

const fmtDateTime = (d: string) =>
  new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: '2-digit', hour: '2-digit', minute: '2-digit' });

const ACTION_TONE: Record<string, BadgeTone> = { create: 'emerald', update: 'amber', delete: 'rose' };
const userOf = (u: ActivityLogEntry['userId']) => (typeof u === 'object' && u ? u : null);

const thClass = 'text-left px-4 py-3 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider';

export const ActivityLog: React.FC = () => {
  const [resource, setResource] = useState('');
  const [action, setAction] = useState('');
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ['activity-logs', resource, action, page],
    queryFn: () =>
      activityApi.listActivityLogs({ resource: resource || undefined, action: action || undefined, page, limit: 25 }),
  });

  return (
    <div className="space-y-5">
      <PageHeader title="Activity Log" subtitle="Who changed what across the system — every create, update and delete, newest first" />

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 flex flex-wrap items-end gap-3">
        <FormField label="Resource">
          <Input
            value={resource}
            placeholder="e.g. medicines, invoices"
            onChange={(e) => {
              setResource(e.target.value);
              setPage(1);
            }}
          />
        </FormField>
        <FormField label="Action">
          <Select
            value={action}
            onChange={(e) => {
              setAction(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All actions</option>
            <option value="create">Create</option>
            <option value="update">Update</option>
            <option value="delete">Delete</option>
          </Select>
        </FormField>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className={thClass}>When</th>
                <th className={thClass}>User</th>
                <th className={thClass}>Action</th>
                <th className={thClass}>Resource</th>
                <th className={thClass}>Request</th>
                <th className={`${thClass} text-right`}>Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-xs text-slate-400">Loading…</td>
                </tr>
              ) : !data || data.docs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10">
                    <EmptyState
                      icon={History}
                      title="No activity yet"
                      message="Create, update and delete actions across the app will appear here as they happen."
                    />
                  </td>
                </tr>
              ) : (
                data.docs.map((log) => {
                  const u = userOf(log.userId);
                  return (
                    <tr key={log._id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3 text-slate-500 whitespace-nowrap">{fmtDateTime(log.createdAt)}</td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-700">{u?.name ?? '—'}</div>
                        {(u?.role ?? log.userRole) && <div className="text-[11px] text-slate-400">{u?.role ?? log.userRole}</div>}
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={ACTION_TONE[log.action] ?? 'slate'}>{log.action}</Badge>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{log.resource}</td>
                      <td className="px-4 py-3 text-xs text-slate-400">
                        <span className="font-semibold text-slate-500">{log.method}</span> {log.path}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Badge tone={log.statusCode < 300 ? 'emerald' : 'amber'}>{log.statusCode}</Badge>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        {data && data.totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100 text-xs text-slate-500">
            <span>
              Page {data.currentPage} of {data.totalPages} · {data.total} entries
            </span>
            <div className="flex items-center gap-2">
              <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                Prev
              </Button>
              <Button variant="secondary" size="sm" disabled={page >= data.totalPages} onClick={() => setPage((p) => p + 1)}>
                Next
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ActivityLog;
