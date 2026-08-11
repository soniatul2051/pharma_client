import { supplierPortalClient, unwrapSupplierPortal } from './supplierPortalClient';

export interface SupplierPortalUser {
  _id: string;
  name: string;
  email: string;
  supplierId: string;
}

export const login = (email: string, password: string) =>
  unwrapSupplierPortal<{ accessToken: string; supplierUser: SupplierPortalUser }>(
    supplierPortalClient.post('/auth/login', { email, password }),
  );

export const getMe = () => unwrapSupplierPortal<SupplierPortalUser>(supplierPortalClient.get('/me'));

export interface SupplierPortalProfile {
  _id: string;
  name: string;
  supplierId?: string;
  phone?: string;
  email?: string;
  gstin?: string;
  paymentTermsDays: number;
  payableBalance: number;
  status: string;
}

export const getProfile = () => unwrapSupplierPortal<SupplierPortalProfile>(supplierPortalClient.get('/profile'));

export interface SupplierPortalPOItem {
  medicineId: string | { _id: string; name: string; unit: string };
  quantity: number;
  rate: number;
  receivedQuantity: number;
}

export interface SupplierPortalPO {
  _id: string;
  poNumber?: string;
  items: SupplierPortalPOItem[];
  status: string;
  orderDate: string;
  expectedDate?: string;
  totalAmount: number;
  notes?: string;
}

export interface PaginatedResult<T> {
  docs: T[];
  total: number;
  currentPage: number;
  pageLimit: number;
  totalPages: number;
}

export const listMyPurchaseOrders = (params: { status?: string; page?: number; limit?: number } = {}) =>
  unwrapSupplierPortal<PaginatedResult<SupplierPortalPO>>(supplierPortalClient.get('/purchase-orders', { params }));

export const getMyPurchaseOrder = (id: string) =>
  unwrapSupplierPortal<SupplierPortalPO>(supplierPortalClient.get(`/purchase-orders/${id}`));

export interface SupplierPortalInvoice {
  _id: string;
  purchaseOrderId: string | { _id: string; poNumber?: string };
  invoiceNumber: string;
  amount: number;
  fileUrl?: string;
  notes?: string;
  status: 'submitted' | 'acknowledged' | 'disputed';
  statusNote?: string;
  createdAt: string;
}

export const listMyInvoices = () => unwrapSupplierPortal<SupplierPortalInvoice[]>(supplierPortalClient.get('/invoices'));

export const submitInvoice = (payload: { purchaseOrderId: string; invoiceNumber: string; amount: number; notes?: string; file?: File }) => {
  const form = new FormData();
  form.append('purchaseOrderId', payload.purchaseOrderId);
  form.append('invoiceNumber', payload.invoiceNumber);
  form.append('amount', String(payload.amount));
  if (payload.notes) form.append('notes', payload.notes);
  if (payload.file) form.append('file', payload.file);
  return unwrapSupplierPortal<SupplierPortalInvoice>(supplierPortalClient.post('/invoices', form));
};

export interface SupplierPortalPayment {
  _id: string;
  amount: number;
  method: string;
  reference?: string;
  note?: string;
  createdAt: string;
}

export const listMyPayments = () => unwrapSupplierPortal<SupplierPortalPayment[]>(supplierPortalClient.get('/payments'));
