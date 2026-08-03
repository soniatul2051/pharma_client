import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { DatabaseBackup, Download, Upload, Settings2 } from 'lucide-react';
import { PageHeader } from '@/shared/ui/PageHeader';
import { Button } from '@/shared/ui/Button';
import { FormField, Input } from '@/shared/ui/Field';
import { EmptyState } from '@/shared/ui/EmptyState';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { toast } from '@/shared/stores/toastStore';
import * as systemAdminApi from '../api/systemAdmin.api';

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
  const [savingConfig, setSavingConfig] = useState(false);

  React.useEffect(() => {
    if (config) {
      setLowStockThreshold(config.defaultLowStockThreshold);
      setExpiryAlertDays(config.defaultExpiryAlertDays);
      setBackupRetentionDays(config.backupRetentionDays);
    }
  }, [config]);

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

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-3">
          <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2"><Settings2 className="h-4 w-4" /> System Configuration</h3>
          <FormField label="Default Low Stock Threshold">
            <Input type="number" min={0} value={lowStockThreshold ?? ''} onChange={(e) => setLowStockThreshold(Number(e.target.value))} />
          </FormField>
          <FormField label="Default Expiry Alert (days)">
            <Input type="number" min={1} value={expiryAlertDays ?? ''} onChange={(e) => setExpiryAlertDays(Number(e.target.value))} />
          </FormField>
          <FormField label="Backup Retention (days)">
            <Input type="number" min={1} value={backupRetentionDays ?? ''} onChange={(e) => setBackupRetentionDays(Number(e.target.value))} />
          </FormField>
          <Button size="sm" onClick={handleSaveConfig} loading={savingConfig}>Save Configuration</Button>
        </div>
      </div>
    </div>
  );
};

export default SystemAdmin;
