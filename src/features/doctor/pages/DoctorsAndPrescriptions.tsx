import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Stethoscope, FileText, CalendarClock, X, Upload, Download } from 'lucide-react';
import { PageHeader } from '@/shared/ui/PageHeader';
import { DataTable, type Column } from '@/shared/ui/DataTable';
import { Badge } from '@/shared/ui/Badge';
import { Button } from '@/shared/ui/Button';
import { FormField, Input, Select, Textarea } from '@/shared/ui/Field';
import { EmptyState } from '@/shared/ui/EmptyState';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { refLabel } from '@/shared/lib/refs';
import { toast } from '@/shared/stores/toastStore';
import type { Doctor, Customer } from '@/shared/types';
import * as customerApi from '@/features/customer/api/customer.api';
import * as invoiceApi from '@/features/invoice/api/invoice.api';
import * as doctorApi from '../api/doctor.api';
import { DoctorFormDrawer } from './DoctorFormDrawer';
import { QueuedImportModal } from '@/shared/components/QueuedImportModal';
import { QueuedExportModal } from '@/shared/components/QueuedExportModal';
import { DOCTOR_IMPORT_FIELDS } from '../components/doctorImportFields';

type Tab = 'doctors' | 'prescriptions' | 'refills';

export const DoctorsAndPrescriptions: React.FC = () => {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<Tab>('prescriptions');
  const [formDoctor, setFormDoctor] = useState<Doctor | null | undefined>(undefined);
  const [importOpen, setImportOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);

  const { data: doctors, isLoading: doctorsLoading, refetch: refetchDoctors } = useQuery({
    queryKey: ['doctors'],
    queryFn: doctorApi.listDoctors,
    enabled: tab === 'doctors',
  });

  const { data: dueRefills, isLoading: refillsLoading } = useQuery({
    queryKey: ['due-refills'],
    queryFn: () => doctorApi.listDueRefills(30),
    enabled: tab === 'refills',
  });

  // Prescriptions tab: customer search + upload + history
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [customerSearch, setCustomerSearch] = useState('');
  const { data: custResults } = useQuery({
    queryKey: ['rx-customer-search', customerSearch],
    queryFn: () => customerApi.listCustomers({ search: customerSearch, limit: 8 }),
    enabled: customerSearch.trim().length >= 2,
  });

  const { data: prescriptions, refetch: refetchRx } = useQuery({
    queryKey: ['prescriptions-for-customer', customer?._id],
    queryFn: () => doctorApi.listPrescriptionsForCustomer(customer!._id),
    enabled: !!customer,
  });

  const { data: history, refetch: refetchHistory } = useQuery({
    queryKey: ['patient-history', customer?._id],
    queryFn: () => doctorApi.getPatientHistory(customer!._id),
    enabled: !!customer,
  });

  const { data: allDoctors } = useQuery({ queryKey: ['doctors-for-select'], queryFn: doctorApi.listDoctors });

  const { data: customerInvoices } = useQuery({
    queryKey: ['customer-invoices-for-rx-link', customer?._id],
    queryFn: () => invoiceApi.listInvoices({ customerId: customer!._id, limit: 20 }),
    enabled: !!customer,
  });

  const [uploadDoctorId, setUploadDoctorId] = useState('');
  const [refillDueDate, setRefillDueDate] = useState('');
  const [uploadNotes, setUploadNotes] = useState('');
  const [uploadInvoiceId, setUploadInvoiceId] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [linkingRxId, setLinkingRxId] = useState<string | null>(null);

  const [allergiesInput, setAllergiesInput] = useState('');
  const [conditionsInput, setConditionsInput] = useState('');
  const [medsInput, setMedsInput] = useState('');
  const [savingHistory, setSavingHistory] = useState(false);

  React.useEffect(() => {
    if (history) {
      setAllergiesInput(history.knownAllergies.join(', '));
      setConditionsInput(history.chronicConditions.join(', '));
      setMedsInput(history.currentMedications.join(', '));
    }
  }, [history]);

  const handleUpload = async () => {
    if (!customer || !file) { setUploadError('Select a customer and a file.'); return; }
    setUploadError('');
    setUploading(true);
    try {
      await doctorApi.uploadPrescription({
        customerId: customer._id,
        doctorId: uploadDoctorId || undefined,
        refillDueDate: refillDueDate || undefined,
        notes: uploadNotes || undefined,
        linkedInvoiceId: uploadInvoiceId || undefined,
        file,
      });
      toast.success('Prescription uploaded');
      setFile(null);
      setUploadDoctorId('');
      setRefillDueDate('');
      setUploadNotes('');
      setUploadInvoiceId('');
      refetchRx();
    } catch (err) {
      setUploadError(apiErrorMessage(err, 'Could not upload prescription.'));
    } finally {
      setUploading(false);
    }
  };

  const handleLinkInvoice = async (prescriptionId: string, invoiceId: string) => {
    setLinkingRxId(prescriptionId);
    try {
      await doctorApi.linkPrescriptionInvoice(prescriptionId, invoiceId);
      toast.success('Linked to invoice');
      refetchRx();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not link this invoice.'));
    } finally {
      setLinkingRxId(null);
    }
  };

  const handleSaveHistory = async () => {
    if (!customer) return;
    setSavingHistory(true);
    try {
      await doctorApi.upsertPatientHistory(customer._id, {
        knownAllergies: allergiesInput.split(',').map((s) => s.trim()).filter(Boolean),
        chronicConditions: conditionsInput.split(',').map((s) => s.trim()).filter(Boolean),
        currentMedications: medsInput.split(',').map((s) => s.trim()).filter(Boolean),
      });
      toast.success('Patient history saved');
      refetchHistory();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not save patient history.'));
    } finally {
      setSavingHistory(false);
    }
  };

  const doctorColumns: Column<Doctor>[] = [
    { key: 'name', header: 'Doctor', render: (d) => <div className="font-semibold text-slate-800">{d.name}</div> },
    { key: 'specialty', header: 'Specialty', render: (d) => d.specialty || '—' },
    { key: 'hospital', header: 'Hospital', render: (d) => d.hospitalAffiliation || '—' },
    { key: 'phone', header: 'Phone', render: (d) => d.phone || '—' },
    { key: 'status', header: 'Status', render: (d) => <Badge tone={d.isActive ? 'emerald' : 'slate'}>{d.isActive ? 'Active' : 'Inactive'}</Badge> },
    {
      key: 'actions',
      header: '',
      render: (d) => <button onClick={() => setFormDoctor(d)} className="text-xs font-semibold text-indigo-600 hover:text-indigo-700">Edit</button>,
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Doctors & Prescriptions"
        subtitle="Doctor directory, prescription uploads, and patient safety checks"
        actions={
          tab === 'doctors' ? (
            <div className="flex items-center gap-2">
              <Button variant="secondary" icon={Download} onClick={() => setExportOpen(true)}>Export</Button>
              <Button variant="secondary" icon={Upload} onClick={() => setImportOpen(true)}>Bulk Import</Button>
              <Button icon={Plus} onClick={() => setFormDoctor(null)}>Add Doctor</Button>
            </div>
          ) : undefined
        }
      />

      <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-200">
        {([
          ['prescriptions', 'Prescriptions', FileText],
          ['doctors', 'Doctors', Stethoscope],
          ['refills', 'Due Refills', CalendarClock],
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

      {tab === 'doctors' && (
        <DataTable
          columns={doctorColumns}
          data={doctors ?? []}
          rowKey={(d) => d._id}
          loading={doctorsLoading}
          emptyTitle="No doctors yet"
          emptyMessage="Add doctors to link them to prescriptions and referrals."
        />
      )}

      {tab === 'refills' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  {['Customer', 'Refill Due', 'Notes'].map((h) => (
                    <th key={h} className="text-left px-4 py-3 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {refillsLoading ? (
                  <tr><td colSpan={3} className="px-4 py-10 text-center text-xs text-slate-400">Loading…</td></tr>
                ) : !dueRefills || dueRefills.length === 0 ? (
                  <tr><td colSpan={3} className="px-4 py-10"><EmptyState title="No refills due" message="Nothing is due for refill within the alert window." /></td></tr>
                ) : (
                  dueRefills.map((rx) => (
                    <tr key={rx._id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3 font-semibold text-slate-700">{refLabel(rx.customerId)}</td>
                      <td className="px-4 py-3"><Badge tone="amber">{rx.refillDueDate ? new Date(rx.refillDueDate).toLocaleDateString('en-IN') : '—'}</Badge></td>
                      <td className="px-4 py-3 text-slate-500">{rx.notes || '—'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'prescriptions' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-1 space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-3">
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Customer</h3>
              {customer ? (
                <div className="flex items-center justify-between bg-slate-50 rounded-xl p-3">
                  <div>
                    <div className="text-sm font-semibold text-slate-800">{customer.name}</div>
                    <div className="text-[11px] text-slate-400">{customer.phone}</div>
                  </div>
                  <button onClick={() => setCustomer(null)} className="text-slate-400 hover:text-rose-600"><X className="h-4 w-4" /></button>
                </div>
              ) : (
                <div className="relative">
                  <Input value={customerSearch} onChange={(e) => setCustomerSearch(e.target.value)} placeholder="Search by name or phone…" />
                  {custResults && custResults.docs.length > 0 && (
                    <div className="absolute z-10 mt-1 w-full bg-white border border-slate-200 rounded-xl shadow-lg max-h-56 overflow-y-auto">
                      {custResults.docs.map((c) => (
                        <button key={c._id} onClick={() => { setCustomer(c); setCustomerSearch(''); }} className="w-full text-left px-3 py-2 hover:bg-slate-50 border-b border-slate-100 last:border-0">
                          <div className="text-sm font-semibold text-slate-800">{c.name}</div>
                          <div className="text-[11px] text-slate-400">{c.phone}</div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {customer && (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-3">
                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Upload Prescription</h3>
                {uploadError && <div className="p-2 bg-red-50 border border-red-200 rounded-lg text-red-600 text-xs">{uploadError}</div>}
                <FormField label="Doctor">
                  <Select value={uploadDoctorId} onChange={(e) => setUploadDoctorId(e.target.value)}>
                    <option value="">None</option>
                    {allDoctors?.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}
                  </Select>
                </FormField>
                <FormField label="Refill Due Date">
                  <Input type="date" value={refillDueDate} onChange={(e) => setRefillDueDate(e.target.value)} />
                </FormField>
                <FormField label="Notes">
                  <Textarea value={uploadNotes} onChange={(e) => setUploadNotes(e.target.value)} />
                </FormField>
                <FormField label="Link to Invoice" hint="Optional — connect this prescription to the sale it was billed against">
                  <Select value={uploadInvoiceId} onChange={(e) => setUploadInvoiceId(e.target.value)}>
                    <option value="">None</option>
                    {customerInvoices?.docs.map((inv) => (
                      <option key={inv._id} value={inv._id}>{inv.invNo} — ₹{inv.grandTotal}</option>
                    ))}
                  </Select>
                </FormField>
                <FormField label="Prescription File" required>
                  <input type="file" accept="image/*,.pdf" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="text-xs" />
                </FormField>
                <Button size="sm" icon={Upload} className="w-full" onClick={handleUpload} loading={uploading}>Upload</Button>
              </div>
            )}

            {customer && (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-3">
                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Patient Safety History</h3>
                <FormField label="Known Allergies" hint="Comma-separated">
                  <Input value={allergiesInput} onChange={(e) => setAllergiesInput(e.target.value)} placeholder="Penicillin, Sulfa" />
                </FormField>
                <FormField label="Chronic Conditions" hint="Comma-separated">
                  <Input value={conditionsInput} onChange={(e) => setConditionsInput(e.target.value)} placeholder="Diabetes, Hypertension" />
                </FormField>
                <FormField label="Current Medications" hint="Comma-separated">
                  <Input value={medsInput} onChange={(e) => setMedsInput(e.target.value)} placeholder="Metformin" />
                </FormField>
                <Button variant="secondary" size="sm" className="w-full" onClick={handleSaveHistory} loading={savingHistory}>Save History</Button>
              </div>
            )}
          </div>

          <div className="lg:col-span-2">
            {!customer ? (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-10">
                <EmptyState icon={FileText} title="Select a customer" message="Search for a customer to view or upload their prescriptions." />
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200">
                        {['Uploaded', 'Doctor', 'Refill Due', 'Notes', 'Invoice', 'File'].map((h) => (
                          <th key={h} className="text-left px-4 py-3 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {!prescriptions || prescriptions.length === 0 ? (
                        <tr><td colSpan={6} className="px-4 py-10"><EmptyState title="No prescriptions yet" message="Upload the first prescription for this customer." /></td></tr>
                      ) : (
                        prescriptions.map((rx) => (
                          <tr key={rx._id} className="hover:bg-slate-50/60">
                            <td className="px-4 py-3 text-slate-600">{new Date(rx.createdAt).toLocaleDateString('en-IN')}</td>
                            <td className="px-4 py-3 text-slate-600">{rx.doctorId ? refLabel(rx.doctorId) : '—'}</td>
                            <td className="px-4 py-3">{rx.refillDueDate ? <Badge tone="amber">{new Date(rx.refillDueDate).toLocaleDateString('en-IN')}</Badge> : '—'}</td>
                            <td className="px-4 py-3 text-slate-500">{rx.notes || '—'}</td>
                            <td className="px-4 py-3">
                              {rx.linkedInvoiceId ? (
                                <Badge tone="emerald">{typeof rx.linkedInvoiceId === 'string' ? 'Linked' : rx.linkedInvoiceId.invNo}</Badge>
                              ) : (
                                <Select
                                  value=""
                                  disabled={linkingRxId === rx._id}
                                  onChange={(e) => e.target.value && handleLinkInvoice(rx._id, e.target.value)}
                                  className="!h-7 !text-[11px] !py-0"
                                >
                                  <option value="">Link…</option>
                                  {customerInvoices?.docs.map((inv) => (
                                    <option key={inv._id} value={inv._id}>{inv.invNo}</option>
                                  ))}
                                </Select>
                              )}
                            </td>
                            <td className="px-4 py-3">
                              <a href={rx.fileUrl} target="_blank" rel="noreferrer" className="text-xs font-semibold text-indigo-600 hover:text-indigo-700">View</a>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {importOpen && (
        <QueuedImportModal
          api={doctorApi.doctorIo}
          title="Bulk Import Doctors"
          queryKey="doctor-bulk-upload"
          targetFields={DOCTOR_IMPORT_FIELDS}
          matchingNote="Existing doctors are matched on registration number (or name where there is none) and left as they are, not duplicated."
          skippedNote="Skipped rows were missing a name, or repeated a registration number already present in the file."
          onClose={() => setImportOpen(false)}
          onImported={() => {
            refetchDoctors();
            queryClient.invalidateQueries({ queryKey: ['doctors-for-select'] });
          }}
        />
      )}

      {exportOpen && (
        <QueuedExportModal
          api={doctorApi.doctorIo}
          title="Export Doctors"
          entityNoun="doctors"
          queryKey="doctor-export"
          onClose={() => setExportOpen(false)}
        />
      )}

      {formDoctor !== undefined && (
        <DoctorFormDrawer
          doctor={formDoctor}
          onClose={() => setFormDoctor(undefined)}
          onSaved={() => { setFormDoctor(undefined); refetchDoctors(); queryClient.invalidateQueries({ queryKey: ['doctors-for-select'] }); }}
        />
      )}
    </div>
  );
};

export default DoctorsAndPrescriptions;
