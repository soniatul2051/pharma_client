import React, { useState } from 'react';
import { Drawer } from '@/shared/ui/Drawer';
import { Button } from '@/shared/ui/Button';
import { FormField, Input } from '@/shared/ui/Field';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { toast } from '@/shared/stores/toastStore';
import { useSessionStore } from '@/features/auth/store/sessionStore';
import * as assetApi from '../api/asset.api';

export const AssetFormDrawer: React.FC<{ onClose: () => void; onSaved: () => void }> = ({ onClose, onSaved }) => {
  const activeBranchId = useSessionStore((s) => s.activeBranchId);
  const [name, setName] = useState('');
  const [type, setType] = useState('');
  const [maintenanceSchedule, setMaintenanceSchedule] = useState('');
  const [nextMaintenanceDate, setNextMaintenanceDate] = useState('');
  const [isColdChainUnit, setIsColdChainUnit] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBranchId) { setError('No active branch selected.'); return; }
    setError('');
    setSaving(true);
    try {
      await assetApi.createAsset({
        branchId: activeBranchId,
        name,
        type,
        maintenanceSchedule: maintenanceSchedule || undefined,
        nextMaintenanceDate: nextMaintenanceDate || undefined,
        isColdChainUnit,
      });
      toast.success('Asset registered');
      onSaved();
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not register asset.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Drawer
      title="Register Asset"
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button size="sm" onClick={handleSubmit} loading={saving}>Register Asset</Button>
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
