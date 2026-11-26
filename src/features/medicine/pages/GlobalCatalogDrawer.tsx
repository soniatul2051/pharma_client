import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { BookOpen, Check, Download, Plus, X } from 'lucide-react';
import { Drawer } from '@/shared/ui/Drawer';
import { SearchInput } from '@/shared/ui/SearchInput';
import { Badge } from '@/shared/ui/Badge';
import { Button } from '@/shared/ui/Button';
import { FormField, Input, Select } from '@/shared/ui/Field';
import { toast } from '@/shared/stores/toastStore';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { useSessionStore } from '@/features/auth/store/sessionStore';
import { Role, ScheduleType } from '@/shared/types';
import * as globalApi from '../api/globalMedicine.api';
import type { GlobalMedicine } from '../api/globalMedicine.api';

interface Props {
  onClose: () => void;
  onAdopted: () => void;
}

export const GlobalCatalogDrawer: React.FC<Props> = ({ onClose, onAdopted }) => {
  const currentUser = useSessionStore((s) => s.currentUser);
  const canReview =
    currentUser?.role === Role.OWNER ||
    currentUser?.role === Role.SUPER_ADMIN ||
    currentUser?.role === Role.ADMIN;

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('approved');
  const [adoptingId, setAdoptingId] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    brandName: '',
    genericName: '',
    saltComposition: '',
    strength: '',
    dosageForm: 'tablet',
    manufacturer: '',
    category: '',
    hsnCode: '3004',
    gstPercent: 12,
    scheduleType: ScheduleType.OTC,
    baseUnit: 'strip',
    barcodes: '',
  });

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['global-medicines', search, statusFilter],
    queryFn: () =>
      globalApi.listGlobalMedicines({
        search: search || undefined,
        approvalStatus: statusFilter || undefined,
        limit: 30,
      }),
  });

  const handleAdopt = async (item: GlobalMedicine) => {
    setAdoptingId(item._id);
    try {
      const res = await globalApi.adoptGlobalMedicine(item._id);
      toast.success(
        res.alreadyAdopted
          ? `${item.brandName} is already in your inventory catalog.`
          : `Imported ${item.brandName} into your medicine master.`,
      );
      onAdopted();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not import medicine.'));
    } finally {
      setAdoptingId(null);
    }
  };

  const handleReview = async (id: string, decision: 'approved' | 'rejected') => {
    try {
      await globalApi.reviewGlobalMedicine(id, decision);
      toast.success(`Catalog entry ${decision}.`);
      refetch();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Review failed.'));
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await globalApi.createGlobalMedicine({
        ...form,
        barcodes: form.barcodes
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      toast.success('Submitted to Global Medicine Catalog.');
      setShowCreate(false);
      refetch();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not create global medicine.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Drawer
      title="Central Medicine Master Catalog"
      subtitle="Search verified global medicines and import into your pharmacy inventory"
      onClose={onClose}
      widthClass="max-w-2xl"
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex-1 min-w-[200px]">
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Search brand, generic, salt, or barcode…"
            />
          </div>
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-36">
            <option value="approved">Approved</option>
            <option value="pending">Pending Review</option>
            <option value="rejected">Rejected</option>
            <option value="">All Statuses</option>
          </Select>
          <Button size="sm" icon={Plus} onClick={() => setShowCreate((v) => !v)}>
            {showCreate ? 'Cancel' : 'Add to Catalog'}
          </Button>
        </div>

        {showCreate && (
          <form
            onSubmit={handleCreate}
            className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <FormField label="Brand Name" required>
                <Input value={form.brandName} onChange={(e) => setForm({ ...form, brandName: e.target.value })} required />
              </FormField>
              <FormField label="Generic Name" required>
                <Input value={form.genericName} onChange={(e) => setForm({ ...form, genericName: e.target.value })} required />
              </FormField>
              <FormField label="Salt Composition" required>
                <Input value={form.saltComposition} onChange={(e) => setForm({ ...form, saltComposition: e.target.value })} required />
              </FormField>
              <FormField label="Manufacturer" required>
                <Input value={form.manufacturer} onChange={(e) => setForm({ ...form, manufacturer: e.target.value })} required />
              </FormField>
              <FormField label="Strength">
                <Input value={form.strength} onChange={(e) => setForm({ ...form, strength: e.target.value })} placeholder="500mg" />
              </FormField>
              <FormField label="Dosage Form">
                <Select value={form.dosageForm} onChange={(e) => setForm({ ...form, dosageForm: e.target.value })}>
                  {['tablet', 'capsule', 'syrup', 'injection', 'ointment', 'drops', 'inhaler', 'powder', 'other'].map((f) => (
                    <option key={f} value={f}>{f}</option>
                  ))}
                </Select>
              </FormField>
              <FormField label="HSN Code">
                <Input value={form.hsnCode} onChange={(e) => setForm({ ...form, hsnCode: e.target.value })} />
              </FormField>
              <FormField label="GST %">
                <Input type="number" value={form.gstPercent} onChange={(e) => setForm({ ...form, gstPercent: Number(e.target.value) })} />
              </FormField>
            </div>
            <FormField label="Barcodes (comma-separated)">
              <Input value={form.barcodes} onChange={(e) => setForm({ ...form, barcodes: e.target.value })} placeholder="8901234567890, 8901234567891" />
            </FormField>
            <div className="flex justify-end">
              <Button type="submit" size="sm" loading={saving}>Submit Catalog Entry</Button>
            </div>
          </form>
        )}

        {isLoading ? (
          <div className="py-10 text-center text-xs text-slate-400">Loading global catalog…</div>
        ) : !data?.docs.length ? (
          <div className="py-10 text-center text-xs text-slate-400">
            <BookOpen className="h-6 w-6 mx-auto mb-2 text-slate-300" />
            No global catalog medicines match your filter.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
            {data.docs.map((item) => (
              <div key={item._id} className="p-3.5 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-bold text-slate-800">{item.brandName}</span>
                    {item.strength && <Badge tone="slate">{item.strength}</Badge>}
                    <Badge tone={item.approvalStatus === 'approved' ? 'emerald' : item.approvalStatus === 'pending' ? 'amber' : 'rose'}>
                      {item.approvalStatus}
                    </Badge>
                    <span className="text-[10px] font-mono text-slate-400">{item.catalogCode} v{item.version}</span>
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {item.saltComposition} · {item.manufacturer} · GST {item.gstPercent}% · {item.scheduleType}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {canReview && item.approvalStatus === 'pending' && (
                    <>
                      <Button size="sm" variant="secondary" icon={Check} onClick={() => handleReview(item._id, 'approved')}>
                        Approve
                      </Button>
                      <Button size="sm" variant="ghost" icon={X} onClick={() => handleReview(item._id, 'rejected')}>
                        Reject
                      </Button>
                    </>
                  )}
                  {item.approvalStatus === 'approved' && (
                    <Button
                      size="sm"
                      icon={Download}
                      loading={adoptingId === item._id}
                      onClick={() => handleAdopt(item)}
                    >
                      Import
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Drawer>
  );
};

export default GlobalCatalogDrawer;
