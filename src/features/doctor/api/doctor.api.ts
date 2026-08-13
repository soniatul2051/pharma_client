import { apiClient, unwrap } from '@/shared/lib/apiClient';
import { makeQueuedIoApi } from '@/shared/lib/queuedIo';
import type {
  Doctor,
  Prescription,
  PatientHistory,
  InteractionFlag,
} from '@/shared/types';

export const listDoctors = () => unwrap<Doctor[]>(apiClient.get('/doctors'));

export interface CreateDoctorInput {
  name: string;
  registrationNo?: string;
  specialty?: string;
  hospitalAffiliation?: string;
  phone?: string;
}

export const createDoctor = (payload: CreateDoctorInput) => unwrap<Doctor>(apiClient.post('/doctors', payload));

export const updateDoctor = (id: string, payload: Partial<CreateDoctorInput> & { isActive?: boolean }) =>
  unwrap<Doctor>(apiClient.patch(`/doctors/${id}`, payload));

export interface UploadPrescriptionInput {
  customerId: string;
  doctorId?: string;
  refillDueDate?: string;
  notes?: string;
  linkedInvoiceId?: string;
  file: File;
}

export const uploadPrescription = (input: UploadPrescriptionInput) => {
  const form = new FormData();
  form.append('customerId', input.customerId);
  if (input.doctorId) form.append('doctorId', input.doctorId);
  if (input.refillDueDate) form.append('refillDueDate', input.refillDueDate);
  if (input.notes) form.append('notes', input.notes);
  if (input.linkedInvoiceId) form.append('linkedInvoiceId', input.linkedInvoiceId);
  form.append('file', input.file);
  return unwrap<Prescription>(apiClient.post('/prescriptions', form));
};

export const linkPrescriptionInvoice = (prescriptionId: string, invoiceId: string) =>
  unwrap<Prescription>(apiClient.patch(`/prescriptions/${prescriptionId}/link-invoice`, { invoiceId }));

export const listPrescriptionsForCustomer = (customerId: string) =>
  unwrap<Prescription[]>(apiClient.get(`/prescriptions/customer/${customerId}`));

export const listDueRefills = (days = 7) =>
  unwrap<Prescription[]>(apiClient.get('/prescriptions/due-refills', { params: { days } }));

export const getPatientHistory = (customerId: string) =>
  unwrap<PatientHistory>(apiClient.get(`/prescriptions/customer/${customerId}/history`));

export const upsertPatientHistory = (customerId: string, payload: Partial<Omit<PatientHistory, 'customerId'>>) =>
  unwrap<PatientHistory>(apiClient.patch(`/prescriptions/customer/${customerId}/history`, payload));

export const checkInteractions = (customerId: string, medicineIds: string[]) =>
  unwrap<{ flags: InteractionFlag[]; requiresAcknowledgment: boolean }>(
    apiClient.get(`/prescriptions/customer/${customerId}/interaction-check`, { params: { medicineIds: medicineIds.join(',') } }),
  );

/**
 * Queued bulk import + export (BULK_DATA_UPLOAD / DATA_EXPORT).
 * Export filters: search, specialty, isActive.
 */
export const doctorIo = makeQueuedIoApi('/doctors', 'doctor');
