import { apiClient, unwrap } from '@/shared/lib/apiClient';
import type { Attendance, Shift, LeaveRequest, LeaveStatus, PayrollRun } from '@/shared/types';

// Must send an explicit {} body — the route's validateRequest(CheckInDto)
// rejects a truly bodyless POST (req.body undefined) even though every field
// on CheckInDto is optional; axios sends no body/Content-Type at all when
// .post() is called with no data argument.
export const checkIn = () => unwrap<Attendance>(apiClient.post('/hr/attendance/check-in', {}));
export const checkOut = () => unwrap<Attendance>(apiClient.post('/hr/attendance/check-out', {}));

export const listAttendance = (params: { employeeId?: string; from?: string; to?: string } = {}) =>
  unwrap<Attendance[]>(apiClient.get('/hr/attendance', { params }));

export interface CreateShiftInput {
  employeeId: string;
  branchId: string;
  date: string;
  startTime: string;
  endTime: string;
}

export const listShifts = (params: { employeeId?: string; branchId?: string } = {}) =>
  unwrap<Shift[]>(apiClient.get('/hr/shifts', { params }));

export const createShift = (payload: CreateShiftInput) => unwrap<Shift>(apiClient.post('/hr/shifts', payload));

export interface CreateLeaveRequestInput {
  fromDate: string;
  toDate: string;
  days: number;
  reason?: string;
}

export const createLeaveRequest = (payload: CreateLeaveRequestInput) =>
  unwrap<LeaveRequest>(apiClient.post('/hr/leave-requests', payload));

export const listLeaveRequests = (params: { employeeId?: string; status?: LeaveStatus } = {}) =>
  unwrap<LeaveRequest[]>(apiClient.get('/hr/leave-requests', { params }));

export const approveLeaveRequest = (id: string) => unwrap<LeaveRequest>(apiClient.patch(`/hr/leave-requests/${id}/approve`));
export const rejectLeaveRequest = (id: string) => unwrap<LeaveRequest>(apiClient.patch(`/hr/leave-requests/${id}/reject`));

export const runPayroll = (month: string, employeeId?: string) =>
  unwrap<PayrollRun[]>(apiClient.post('/hr/payroll/run', { month, employeeId }));

export const listPayrollRuns = (params: { month?: string; employeeId?: string } = {}) =>
  unwrap<PayrollRun[]>(apiClient.get('/hr/payroll', { params }));
