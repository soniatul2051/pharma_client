import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { DatabaseBackup, Download, Upload, Settings2, X, Plus } from 'lucide-react';
import { PageHeader } from '@/shared/ui/PageHeader';
import { Button } from '@/shared/ui/Button';
import { FormField, Input, Textarea } from '@/shared/ui/Field';
import { EmptyState } from '@/shared/ui/EmptyState';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { toast } from '@/shared/stores/toastStore';
import { ScheduleType, SCHEDULE_LABELS, type NotificationTemplates } from '@/shared/types';
import * as systemAdminApi from '../api/systemAdmin.api';
import { StorageUsageCard } from '@/features/storage/components/StorageUsageCard';

export const SystemAdmin: React.FC = () => {
  const [backingUp, setBackingUp] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);

  const { data: backupData, refetch: refetchBackups } = useQuery({ queryKey: ['backups'], queryFn: systemAdminApi.getBackups });
  const { data: config, refetch: refetchConfig } = useQuery({ queryKey: ['system-config'], queryFn: systemAdminApi.getSystemConfig });

  const [lowStockThreshold, setLowStockThreshold] = useState<number | null>(null);
  const [expiryAlertDays, setExpiryAlertDays] = useState<number | null>(null);
  const [backupRetentionDays, setBackupRetentionDays] = useState<number | null>(null);
  const [gstRateOptions, setGstRateOptions] = useState<number[]>([]);
  const [newGstRate, setNewGstRate] = useState('');
  const [enabledScheduleTypes, setEnabledScheduleTypes] = useState<ScheduleType[]>([]);
  const [notificationTemplates, setNotificationTemplates] = useState<NotificationTemplates>({});
  const [savingConfig, setSavingConfig] = useState(false);

  React.useEffect(() => {
    if (config) {
      setLowStockThreshold(config.defaultLowStockThreshold);
      setExpiryAlertDays(config.defaultExpiryAlertDays);
      setBackupRetentionDays(config.backupRetentionDays);
      setGstRateOptions(config.gstRateOptions ?? []);
      setEnabledScheduleTypes(config.enabledScheduleTypes ?? Object.values(ScheduleType));
      setNotificationTemplates(config.notificationTemplates ?? {});
    }
  }, [config]);

  const addGstRate = () => {
    const n = Number(newGstRate);
    if (!Number.isFinite(n) || n < 0 || gstRateOptions.includes(n)) return;
    setGstRateOptions((prev) => [...prev, n].sort((a, b) => a - b));
    setNewGstRate('');
  };
  const removeGstRate = (n: number) => setGstRateOptions((prev) => prev.filter((r) => r !== n));

  const toggleScheduleType = (s: ScheduleType) =>
    setEnabledScheduleTypes((prev) => (prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]));

  const handleBackup = async () => {
    setBackingUp(true);
    try {
      await systemAdminApi.triggerBackup();
      toast.success('Backup completed');
      refetchBackups();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Backup failed.'));
    } finally {
      setBackingUp(false);
    }
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const res = await systemAdminApi.exportBusinessData();
      const url = URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = `pharmacore-export-${Date.now()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Export downloaded');
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Export failed.'));
    } finally {
      setExporting(false);
    }
  };

  const handleImport = async () => {
    if (!importFile) return;
    setImporting(true);
    try {
      const result = await systemAdminApi.importMedicines(importFile);
      toast.success(`Imported ${result.imported}, failed ${result.failed}`);
      setImportFile(null);
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Import failed.'));
    } finally {
      setImporting(false);
    }
  };

  const handleSaveConfig = async () => {
    setSavingConfig(true);
    try {
      await systemAdminApi.updateSystemConfig({
        defaultLowStockThreshold: lowStockThreshold ?? undefined,
        defaultExpiryAlertDays: expiryAlertDays ?? undefined,
        backupRetentionDays: backupRetentionDays ?? undefined,
        gstRateOptions,
        enabledScheduleTypes,
        notificationTemplates,
      });
      toast.success('Configuration saved');
      refetchConfig();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not save configuration.'));
    } finally {
      setSavingConfig(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader title="System Admin" subtitle="Backups, data export/import, and system configuration" />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-3">
          <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2"><DatabaseBackup className="h-4 w-4" /> Backups</h3>
          <Button size="sm" onClick={handleBackup} loading={backingUp}>Run Backup Now</Button>
          <div className="pt-2">
            {!backupData || backupData.backups.length === 0 ? (
              <EmptyState title="No backups yet" message="Run a backup to create your first snapshot." />
            ) : (
              <div className="space-y-1.5">
                {backupData.backups.map((b) => (
                  <div key={b.fileName} className="flex justify-between text-xs bg-slate-50 rounded-lg p-2">
                    <span className="text-slate-600">{b.fileName}</span>
                    <span className="text-slate-400">{new Date(b.createdAt).toLocaleString('en-IN')}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-3">
          <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2"><Download className="h-4 w-4" /> Full Data Export</h3>
          <p className="text-xs text-slate-500">Download a complete JSON export of this business's data.</p>
          <Button size="sm" onClick={handleExport} loading={exporting}>Export All Data</Button>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-3">
          <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2"><Upload className="h-4 w-4" /> Bulk Medicine Import</h3>
          <p className="text-xs text-slate-500">Upload a CSV/Excel file with medicine master + opening stock.</p>
          <input type="file" accept=".csv,.xls,.xlsx" onChange={(e) => setImportFile(e.target.files?.[0] ?? null)} className="text-xs" />
          <Button size="sm" onClick={handleImport} loading={importing} disabled={!importFile}>Import</Button>
        </div>

        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-5">
          <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2"><Settings2 className="h-4 w-4" /> System Configuration</h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <FormField label="Default Low Stock Threshold">
              <Input type="number" min={0} value={lowStockThreshold ?? ''} onChange={(e) => setLowStockThreshold(Number(e.target.value))} />
            </FormField>
            <FormField label="Default Expiry Alert (days)">
              <Input type="number" min={1} value={expiryAlertDays ?? ''} onChange={(e) => setExpiryAlertDays(Number(e.target.value))} />
            </FormField>
            <FormField label="Backup Retention (days)">
              <Input type="number" min={1} value={backupRetentionDays ?? ''} onChange={(e) => setBackupRetentionDays(Number(e.target.value))} />
            </FormField>
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-700 mb-1.5">GST Rate Options</p>
            <p className="text-[10.5px] text-slate-400 mb-2">Rates offered on the medicine form's GST% dropdown.</p>
            <div className="flex flex-wrap items-center gap-1.5 mb-2">
              {gstRateOptions.map((r) => (
                <span key={r} className="inline-flex items-center gap-1 pl-2.5 pr-1.5 py-1 rounded-lg bg-indigo-50 border border-indigo-100 text-indigo-700 text-xs font-semibold">
                  {r}%
                  <button type="button" onClick={() => removeGstRate(r)} className="hover:text-rose-600"><X className="h-3 w-3" /></button>
                </span>
              ))}
              {gstRateOptions.length === 0 && <span className="text-[11px] text-slate-400">No rates configured.</span>}
            </div>
            <div className="flex items-center gap-2">
              <Input
                type="number"
                min={0}
                max={100}
                value={newGstRate}
                onChange={(e) => setNewGstRate(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addGstRate(); } }}
                placeholder="e.g. 12"
                className="max-w-[120px]"
              />
              <Button type="button" size="sm" variant="secondary" icon={Plus} onClick={addGstRate}>Add Rate</Button>
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-700 mb-1.5">Drug Schedule List</p>
            <p className="text-[10.5px] text-slate-400 mb-2">Which regulatory schedules this pharmacy deals in — unchecked schedules are hidden from the medicine form.</p>
            <div className="flex flex-wrap gap-1.5">
              {Object.values(ScheduleType).map((s) => (
                <label
                  key={s}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                    enabledScheduleTypes.includes(s) ? 'bg-indigo-50 border-indigo-200 text-indigo-700' : 'bg-slate-50 border-slate-200 text-slate-500'
                  }`}
                >
                  <input type="checkbox" checked={enabledScheduleTypes.includes(s)} onChange={() => toggleScheduleType(s)} className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600" />
                  {SCHEDULE_LABELS[s]}
                </label>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-700 mb-1.5">Notification Templates</p>
            <p className="text-[10.5px] text-slate-400 mb-2">Optional overrides for the auto-generated wording sent by the low-stock, expiry, dues, and birthday reminders. Leave blank to use the default text.</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <FormField label="Low Stock Alert">
                <Textarea rows={2} value={notificationTemplates.lowStock ?? ''} onChange={(e) => setNotificationTemplates((t) => ({ ...t, lowStock: e.target.value }))} placeholder="Default: stock of {{medicine}} is low ({{qty}} left)" className="text-xs" />
              </FormField>
              <FormField label="Expiry Alert">
                <Textarea rows={2} value={notificationTemplates.expiry ?? ''} onChange={(e) => setNotificationTemplates((t) => ({ ...t, expiry: e.target.value }))} placeholder="Default: batch {{batchNo}} of {{medicine}} expires on {{date}}" className="text-xs" />
              </FormField>
              <FormField label="Payment Reminder">
                <Textarea rows={2} value={notificationTemplates.paymentReminder ?? ''} onChange={(e) => setNotificationTemplates((t) => ({ ...t, paymentReminder: e.target.value }))} placeholder="Default: you have an outstanding due of {{amount}}" className="text-xs" />
              </FormField>
              <FormField label="Birthday Greeting">
                <Textarea rows={2} value={notificationTemplates.birthdayGreeting ?? ''} onChange={(e) => setNotificationTemplates((t) => ({ ...t, birthdayGreeting: e.target.value }))} placeholder="Default: Happy Birthday, {{name}}! From all of us." className="text-xs" />
              </FormField>
            </div>
          </div>

          <Button size="sm" onClick={handleSaveConfig} loading={savingConfig}>Save Configuration</Button>
        </div>
      </div>

      <StorageUsageCard />
    </div>
  );
};

export default SystemAdmin;
