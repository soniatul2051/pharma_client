import { apiClient, unwrap } from '@/shared/lib/apiClient';

export const listTerritories = () => unwrap<any[]>(apiClient.get('/online-store/sfa/territories'));
export const createTerritory = (payload: { name: string; code: string; level: string; monthlyTarget?: number }) =>
  unwrap<any>(apiClient.post('/online-store/sfa/territories', payload));

export const listDcrs = () => unwrap<any[]>(apiClient.get('/online-store/sfa/dcrs'));
export const createDcr = (payload: {
  callType: 'doctor' | 'chemist' | 'stockist';
  contactName: string;
  productsDiscussed?: string[];
  feedback?: string;
  status?: 'draft' | 'submitted';
  locationConsent?: boolean;
}) => unwrap<any>(apiClient.post('/online-store/sfa/dcrs', payload));
export const reviewDcr = (id: string, decision: 'approved' | 'rejected') =>
  unwrap<any>(apiClient.patch(`/online-store/sfa/dcrs/${id}/review`, { decision }));

export const listTourPlans = () => unwrap<any[]>(apiClient.get('/online-store/sfa/tour-plans'));
export const listSamples = () => unwrap<any[]>(apiClient.get('/online-store/sfa/samples'));
export const listVisualAids = () => unwrap<any[]>(apiClient.get('/online-store/sfa/visual-aids'));
export const listTargets = () => unwrap<any[]>(apiClient.get('/online-store/sfa/targets'));
export const listFieldExpenses = () => unwrap<any[]>(apiClient.get('/online-store/sfa/expenses'));
export const submitFieldExpense = (payload: {
  category: 'travel' | 'daily_allowance' | 'fuel' | 'hotel_food' | 'other';
  amount: number;
  notes?: string;
}) => unwrap<any>(apiClient.post('/online-store/sfa/expenses', payload));
export const reviewFieldExpense = (id: string, status: 'approved' | 'rejected' | 'reimbursed') =>
  unwrap<any>(apiClient.patch(`/online-store/sfa/expenses/${id}/review`, { status }));
