import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Clock, CalendarDays, Wallet, IndianRupee, Plus, Check, X as XIcon, FileText } from 'lucide-react';
import { PageHeader } from '@/shared/ui/PageHeader';
import { Button } from '@/shared/ui/Button';
import { openBlobInNewTab } from '@/shared/ui/ExportMenu';
import { Badge, StatusBadge } from '@/shared/ui/Badge';
import { FormField, Input, Select, Textarea } from '@/shared/ui/Field';
import { EmptyState } from '@/shared/ui/EmptyState';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { refLabel } from '@/shared/lib/refs';
import { toast } from '@/shared/stores/toastStore';
import { useSessionStore } from '@/features/auth/store/sessionStore';
import { Role, LeaveStatus } from '@/shared/types';
import * as branchApi from '@/features/branch/api/branch.api';
import * as userApi from '@/features/user/api/user.api';
import * as hrApi from '../api/hr.api';

type Tab = 'attendance' | 'shifts' | 'leave' | 'payroll';
const currency = (n: number) => `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
const HR_ROLES: string[] = [Role.OWNER, Role.SUPER_ADMIN, Role.ADMIN, Role.HR_MANAGER];

const currentMonth = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

export const HRAndPayroll: React.FC = () => {
  const currentUser = useSessionStore((s) => s.currentUser);
  const isHR = currentUser ? HR_ROLES.includes(currentUser.role) : false;
  const [tab, setTab] = useState<Tab>('attendance');

  const { data: users } = useQuery({ queryKey: ['users-for-hr'], queryFn: userApi.listUsers });
  const { data: branches } = useQuery({ queryKey: ['branches'], queryFn: branchApi.listBranches });

  // ── Attendance ──
  const [checkingInOut, setCheckingInOut] = useState(false);
  const { data: attendance, refetch: refetchAttendance } = useQuery({
    queryKey: ['hr-attendance'],
    queryFn: () => hrApi.listAttendance(),
    enabled: tab === 'attendance',
  });

  const handleCheckIn = async () => {
    setCheckingInOut(true);
    try {
      await hrApi.checkIn();
      toast.success('Checked in');
      refetchAttendance();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not check in.'));
    } finally {
      setCheckingInOut(false);
    }
  };
  const handleCheckOut = async () => {
    setCheckingInOut(true);
    try {
      await hrApi.checkOut();
      toast.success('Checked out');
      refetchAttendance();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not check out.'));
    } finally {
      setCheckingInOut(false);
    }
  };

  // ── Shifts ──
  const [showShiftForm, setShowShiftForm] = useState(false);
  const [shiftForm, setShiftForm] = useState({ employeeId: '', branchId: '', date: '', startTime: '09:00', endTime: '18:00' });
  const [savingShift, setSavingShift] = useState(false);
  const { data: shifts, refetch: refetchShifts } = useQuery({
    queryKey: ['hr-shifts'],
    queryFn: () => hrApi.listShifts(),
    enabled: tab === 'shifts',
  });

  const handleCreateShift = async () => {
    setSavingShift(true);
    try {
      await hrApi.createShift(shiftForm);
      toast.success('Shift scheduled');
      setShowShiftForm(false);
      setShiftForm({ employeeId: '', branchId: '', date: '', startTime: '09:00', endTime: '18:00' });
      refetchShifts();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not schedule shift.'));
    } finally {
      setSavingShift(false);
    }
  };

  // ── Leave ──
  const [showLeaveForm, setShowLeaveForm] = useState(false);
  const [leaveForm, setLeaveForm] = useState({ fromDate: '', toDate: '', days: 1, reason: '' });
  const [savingLeave, setSavingLeave] = useState(false);
  const [resolvingId, setResolvingId] = useState<string | null>(null);
  const { data: leaveRequests, refetch: refetchLeave } = useQuery({
    queryKey: ['hr-leave'],
    queryFn: () => hrApi.listLeaveRequests(),
    enabled: tab === 'leave',
  });

  const handleSubmitLeave = async () => {
    setSavingLeave(true);
    try {
      await hrApi.createLeaveRequest(leaveForm);
      toast.success('Leave request submitted');
      setShowLeaveForm(false);
      setLeaveForm({ fromDate: '', toDate: '', days: 1, reason: '' });
      refetchLeave();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not submit leave request.'));
    } finally {
      setSavingLeave(false);
    }
  };

  const handleResolveLeave = async (id: string, approve: boolean) => {
    setResolvingId(id);
    try {
      await (approve ? hrApi.approveLeaveRequest(id) : hrApi.rejectLeaveRequest(id));
      toast.success(approve ? 'Leave approved' : 'Leave rejected');
      refetchLeave();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not resolve leave request.'));
    } finally {
      setResolvingId(null);
    }
  };

  // ── Payroll ──
  const [payrollMonth, setPayrollMonth] = useState(currentMonth());
  const [runningPayroll, setRunningPayroll] = useState(false);
  const [downloadingPayslip, setDownloadingPayslip] = useState<string | null>(null);
  const { data: payrollRuns, refetch: refetchPayroll } = useQuery({
    queryKey: ['hr-payroll', payrollMonth],
    queryFn: () => hrApi.listPayrollRuns({ month: payrollMonth }),
    enabled: tab === 'payroll',
  });

  const handleRunPayroll = async () => {
    setRunningPayroll(true);
    try {
      const runs = await hrApi.runPayroll(payrollMonth);
      toast.success(`Payroll generated for ${runs.length} employee(s)`);
      refetchPayroll();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not run payroll.'));
    } finally {
      setRunningPayroll(false);
    }
  };

  const handleDownloadPayslip = async (runId: string) => {
    setDownloadingPayslip(runId);
    try {
      const blob = await hrApi.downloadPayslip(runId);
      openBlobInNewTab(blob);
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not generate the payslip.'));
    } finally {
      setDownloadingPayslip(null);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader title="HR & Payroll" subtitle="Attendance, shift scheduling, leave, and monthly payroll" />

      <div className="flex items-center gap-1.5 border-b border-slate-200 flex-wrap">
        {([
          ['attendance', 'Attendance', Clock],
          ['shifts', 'Shifts', CalendarDays],
          ['leave', 'Leave Requests', Wallet],
          ['payroll', 'Payroll', IndianRupee],
        ] as const).map(([key, label, Icon]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold border-b-2 -mb-px transition-colors ${
              tab === key ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-400 hover:text-slate-600'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </button>
        ))}
      </div>

      {tab === 'attendance' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 flex gap-3">
            <Button size="sm" onClick={handleCheckIn} loading={checkingInOut}>Check In</Button>
            <Button size="sm" variant="secondary" onClick={handleCheckOut} loading={checkingInOut}>Check Out</Button>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200">
                    {['Date', 'Employee', 'Check In', 'Check Out', 'Source'].map((h) => (
                      <th key={h} className="text-left px-4 py-3 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {!attendance || attendance.length === 0 ? (
                    <tr><td colSpan={5} className="px-4 py-10"><EmptyState icon={Clock} title="No attendance recorded" message="Check in to start tracking today's attendance." /></td></tr>
                  ) : (
                    attendance.map((a) => (
                      <tr key={a._id} className="hover:bg-slate-50/60">
                        <td className="px-4 py-3 text-slate-600">{new Date(a.date).toLocaleDateString('en-IN')}</td>
                        <td className="px-4 py-3 font-semibold text-slate-700">{refLabel(a.employeeId)}</td>
                        <td className="px-4 py-3 text-slate-600">{a.checkIn ? new Date(a.checkIn).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '—'}</td>
                        <td className="px-4 py-3 text-slate-600">{a.checkOut ? new Date(a.checkOut).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '—'}</td>
                        <td className="px-4 py-3"><Badge tone="slate">{a.source}</Badge></td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'shifts' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button size="sm" icon={Plus} onClick={() => setShowShiftForm((v) => !v)}>{showShiftForm ? 'Cancel' : 'Schedule Shift'}</Button>
          </div>
          {showShiftForm && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <FormField label="Employee" required>
                  <Select value={shiftForm.employeeId} onChange={(e) => setShiftForm((f) => ({ ...f, employeeId: e.target.value }))}>
                    <option value="">Select…</option>
                    {users?.map((u) => <option key={u._id} value={u._id}>{u.name}</option>)}
                  </Select>
                </FormField>
                <FormField label="Branch" required>
                  <Select value={shiftForm.branchId} onChange={(e) => setShiftForm((f) => ({ ...f, branchId: e.target.value }))}>
                    <option value="">Select…</option>
                    {branches?.map((b) => <option key={b._id} value={b._id}>{b.name}</option>)}
                  </Select>
                </FormField>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <FormField label="Date" required><Input type="date" value={shiftForm.date} onChange={(e) => setShiftForm((f) => ({ ...f, date: e.target.value }))} /></FormField>
                <FormField label="Start Time" required><Input type="time" value={shiftForm.startTime} onChange={(e) => setShiftForm((f) => ({ ...f, startTime: e.target.value }))} /></FormField>
                <FormField label="End Time" required><Input type="time" value={shiftForm.endTime} onChange={(e) => setShiftForm((f) => ({ ...f, endTime: e.target.value }))} /></FormField>
              </div>
              <Button size="sm" onClick={handleCreateShift} loading={savingShift} disabled={!shiftForm.employeeId || !shiftForm.branchId || !shiftForm.date}>Schedule</Button>
            </div>
          )}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200">
                    {['Date', 'Employee', 'Time'].map((h) => (
                      <th key={h} className="text-left px-4 py-3 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {!shifts || shifts.length === 0 ? (
                    <tr><td colSpan={3} className="px-4 py-10"><EmptyState icon={CalendarDays} title="No shifts scheduled" message="Schedule a shift to plan staff coverage." /></td></tr>
                  ) : (
                    shifts.map((s) => (
                      <tr key={s._id} className="hover:bg-slate-50/60">
                        <td className="px-4 py-3 text-slate-600">{new Date(s.date).toLocaleDateString('en-IN')}</td>
                        <td className="px-4 py-3 font-semibold text-slate-700">{users?.find((u) => u._id === s.employeeId)?.name ?? s.employeeId}</td>
                        <td className="px-4 py-3 text-slate-600">{s.startTime} – {s.endTime}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'leave' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button size="sm" icon={Plus} onClick={() => setShowLeaveForm((v) => !v)}>{showLeaveForm ? 'Cancel' : 'Request Leave'}</Button>
          </div>
          {showLeaveForm && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <FormField label="From" required><Input type="date" value={leaveForm.fromDate} onChange={(e) => setLeaveForm((f) => ({ ...f, fromDate: e.target.value }))} /></FormField>
                <FormField label="To" required><Input type="date" value={leaveForm.toDate} onChange={(e) => setLeaveForm((f) => ({ ...f, toDate: e.target.value }))} /></FormField>
                <FormField label="Days" required><Input type="number" min={1} value={leaveForm.days} onChange={(e) => setLeaveForm((f) => ({ ...f, days: Number(e.target.value) }))} /></FormField>
              </div>
              <FormField label="Reason"><Textarea value={leaveForm.reason} onChange={(e) => setLeaveForm((f) => ({ ...f, reason: e.target.value }))} /></FormField>
              <Button size="sm" onClick={handleSubmitLeave} loading={savingLeave} disabled={!leaveForm.fromDate || !leaveForm.toDate}>Submit Request</Button>
            </div>
          )}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200">
                    {['Employee', 'From', 'To', 'Days', 'Reason', 'Status', ''].map((h) => (
                      <th key={h} className="text-left px-4 py-3 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {!leaveRequests || leaveRequests.length === 0 ? (
                    <tr><td colSpan={7} className="px-4 py-10"><EmptyState icon={Wallet} title="No leave requests" message="Submitted leave requests will show up here." /></td></tr>
                  ) : (
                    leaveRequests.map((l) => (
                      <tr key={l._id} className="hover:bg-slate-50/60">
                        <td className="px-4 py-3 font-semibold text-slate-700">{refLabel(l.employeeId)}</td>
                        <td className="px-4 py-3 text-slate-600">{new Date(l.fromDate).toLocaleDateString('en-IN')}</td>
                        <td className="px-4 py-3 text-slate-600">{new Date(l.toDate).toLocaleDateString('en-IN')}</td>
                        <td className="px-4 py-3 text-slate-600">{l.days}</td>
                        <td className="px-4 py-3 text-slate-500">{l.reason || '—'}</td>
                        <td className="px-4 py-3"><StatusBadge status={l.status} /></td>
                        <td className="px-4 py-3 text-right">
                          {l.status === LeaveStatus.PENDING && isHR && (
                            <div className="flex items-center justify-end gap-2">
                              <button disabled={resolvingId === l._id} onClick={() => handleResolveLeave(l._id, true)} className="text-emerald-600 hover:text-emerald-700 disabled:opacity-50"><Check className="h-4 w-4" /></button>
                              <button disabled={resolvingId === l._id} onClick={() => handleResolveLeave(l._id, false)} className="text-rose-600 hover:text-rose-700 disabled:opacity-50"><XIcon className="h-4 w-4" /></button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'payroll' && isHR && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 flex items-end gap-3">
            <FormField label="Month">
              <Input type="month" value={payrollMonth} onChange={(e) => setPayrollMonth(e.target.value)} />
            </FormField>
            <Button size="sm" onClick={handleRunPayroll} loading={runningPayroll}>Run Payroll</Button>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200">
                    {['Employee', 'Basic', 'HRA', 'Allowances', 'Deductions', 'Leave Deduction', 'Commission', 'Gross', 'Net Pay', 'Payslip'].map((h) => (
                      <th key={h} className="text-left px-4 py-3 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {!payrollRuns || payrollRuns.length === 0 ? (
                    <tr><td colSpan={10} className="px-4 py-10"><EmptyState icon={IndianRupee} title="No payroll run for this month" message="Run payroll to generate payslips for all staff." /></td></tr>
                  ) : (
                    payrollRuns.map((p) => (
                      <tr key={p._id} className="hover:bg-slate-50/60">
                        <td className="px-4 py-3 font-semibold text-slate-700">{refLabel(p.employeeId)}</td>
                        <td className="px-4 py-3 text-slate-600">{currency(p.basic)}</td>
                        <td className="px-4 py-3 text-slate-600">{currency(p.hra)}</td>
                        <td className="px-4 py-3 text-slate-600">{currency(p.allowances)}</td>
                        <td className="px-4 py-3 text-slate-600">{currency(p.deductions)}</td>
                        <td className="px-4 py-3 text-rose-600">{p.leaveDeduction > 0 ? `−${currency(p.leaveDeduction)}` : currency(0)}</td>
                        <td className="px-4 py-3 text-emerald-600">{p.commissionEarned > 0 ? `+${currency(p.commissionEarned)}` : currency(0)}</td>
                        <td className="px-4 py-3 text-slate-600">{currency(p.grossPay)}</td>
                        <td className="px-4 py-3 font-bold text-slate-800">{currency(p.netPay)}</td>
                        <td className="px-4 py-3">
                          <Button
                            variant="secondary"
                            size="xs"
                            icon={FileText}
                            loading={downloadingPayslip === p._id}
                            onClick={() => handleDownloadPayslip(p._id)}
                          >
                            Payslip
                          </Button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default HRAndPayroll;
