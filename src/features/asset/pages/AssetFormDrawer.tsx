import React, { useState } from 'react';
import { Drawer } from '@/shared/ui/Drawer';
import { Button } from '@/shared/ui/Button';
import { FormField, Input } from '@/shared/ui/Field';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { toast } from '@/shared/stores/toastStore';
import { useSessionStore } from '@/features/auth/store/sessionStore';
import type { Asset } from '@/shared/types';
import * as assetApi from '../api/asset.api';

const toDateInput = (d?: string) => (d ? d.split('T')[0] : '');

export const AssetFormDrawer: React.FC<{ asset?: Asset | null; onClose: () => void; onSaved: () => void }> = ({ asset, onClose, onSaved }) => {
  const activeBranchId = useSessionStore((s) => s.activeBranchId);
  const [name, setName] = useState(asset?.name ?? '');
  const [type, setType] = useState(asset?.type ?? '');
  const [purchaseDate, setPurchaseDate] = useState(toDateInput(asset?.purchaseDate));
  const [warrantyExpiry, setWarrantyExpiry] = useState(toDateInput(asset?.warrantyExpiry));
  const [maintenanceSchedule, setMaintenanceSchedule] = useState(asset?.maintenanceSchedule ?? '');
  const [nextMaintenanceDate, setNextMaintenanceDate] = useState(toDateInput(asset?.nextMaintenanceDate));
  const [isColdChainUnit, setIsColdChainUnit] = useState(asset?.isColdChainUnit ?? false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      if (asset) {
        await assetApi.updateAsset(asset._id, {
          name,
          type,
          purchaseDate: purchaseDate || undefined,
          warrantyExpiry: warrantyExpiry || undefined,
          maintenanceSchedule: maintenanceSchedule || undefined,
          nextMaintenanceDate: nextMaintenanceDate || undefined,
          isColdChainUnit,
        });
        toast.success('Asset updated');
      } else {
        if (!activeBranchId) { setError('No active branch selected.'); setSaving(false); return; }
        await assetApi.createAsset({
          branchId: activeBranchId,
          name,
          type,
          purchaseDate: purchaseDate || undefined,
          warrantyExpiry: warrantyExpiry || undefined,
          maintenanceSchedule: maintenanceSchedule || undefined,
          nextMaintenanceDate: nextMaintenanceDate || undefined,
          isColdChainUnit,
        });
        toast.success('Asset registered');
      }
      onSaved();
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not save asset.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Drawer
      title={asset ? 'Edit Asset' : 'Register Asset'}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button size="sm" onClick={handleSubmit} loading={saving}>{asset ? 'Save Changes' : 'Register Asset'}</Button>
        </>
      }
    >
      {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-xs">{error}</div>}
      <form onSubmit={handleSubmit} className="space-y-4">
        <FormField label="Asset Name" required>
          <Input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Vaccine Refrigerator #1" />
        </FormField>
        <FormField label="Type" required>
          <Input required value={type} onChange={(e) => setType(e.target.value)} placeholder="refrigerator" />
        </FormField>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FormField label="Purchase Date">
            <Input type="date" value={purchaseDate} onChange={(e) => setPurchaseDate(e.target.value)} />
          </FormField>
          <FormField label="Warranty Expiry">
            <Input type="date" value={warrantyExpiry} onChange={(e) => setWarrantyExpiry(e.target.value)} />
          </FormField>
        </div>
        <FormField label="Maintenance Schedule">
          <Input value={maintenanceSchedule} onChange={(e) => setMaintenanceSchedule(e.target.value)} placeholder="Quarterly" />
        </FormField>
        <FormField label="Next Maintenance Date">
          <Input type="date" value={nextMaintenanceDate} onChange={(e) => setNextMaintenanceDate(e.target.value)} />
        </FormField>
        <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer">
          <input type="checkbox" checked={isColdChainUnit} onChange={(e) => setIsColdChainUnit(e.target.checked)} className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600" />
          <span className="text-xs font-semibold text-slate-700">Cold-chain storage unit</span>
        </label>
      </form>
    </Drawer>
  );
};

export default AssetFormDrawer;
