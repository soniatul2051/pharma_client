import React, { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Zap, Lock, LockOpen, Loader2, Save } from 'lucide-react';
import { Modal } from '@/shared/ui/Modal';
import { Button } from '@/shared/ui/Button';
import { Badge } from '@/shared/ui/Badge';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { toast } from '@/shared/stores/toastStore';
import { ROLE_LABELS, type User } from '@/shared/types';
import * as permissionApi from '../api/permission.api';

// Mirrors backend constants/index.ts RESOURCES/ACTIONS string values exactly —
// these are plain data on the wire, not a shared enum between front/backend.
const ACTIONS = ['create', 'read', 'update', 'delete'] as const;
type ActionKey = (typeof ACTIONS)[number];

const ACTION_LABELS: Record<ActionKey, string> = { create: 'Create', read: 'Read', update: 'Update', delete: 'Delete' };

const RESOURCE_GROUPS: { label: string; resources: { key: string; label: string }[] }[] = [
  {
    label: 'Sales',
    resources: [
      { key: 'invoice_management', label: 'Invoices' },
      { key: 'customer_management', label: 'Customers' },
      { key: 'scheme_management', label: 'Schemes' },
    ],
  },
  {
    label: 'Inventory',
    resources: [
      { key: 'medicine_management', label: 'Medicines' },
      { key: 'batch_management', label: 'Batches' },
      { key: 'stock_transfer_management', label: 'Stock Transfers' },
      { key: 'asset_management', label: 'Assets' },
    ],
  },
  {
    label: 'Purchasing',
    resources: [
      { key: 'supplier_management', label: 'Suppliers' },
      { key: 'purchase_order_management', label: 'Purchase Orders' },
    ],
  },
  {
    label: 'Patient Care',
    resources: [
      { key: 'doctor_management', label: 'Doctors' },
      { key: 'prescription_management', label: 'Prescriptions' },
      { key: 'insurance_management', label: 'Insurance' },
    ],
  },
  {
    label: 'Finance',
    resources: [
      { key: 'expense_management', label: 'Expenses' },
      { key: 'payment_management', label: 'Payments' },
      { key: 'report_management', label: 'Reports' },
      { key: 'compliance_management', label: 'Compliance' },
    ],
  },
  {
    label: 'People',
    resources: [
      { key: 'crm_management', label: 'CRM & Marketing' },
      { key: 'hr_management', label: 'HR & Payroll' },
    ],
  },
  {
    label: 'Organization',
    resources: [
      { key: 'branch_management', label: 'Branches' },
      { key: 'user_management', label: 'Users' },
      { key: 'online_store_management', label: 'Online Store & SFA' },
    ],
  },
];

const ALL_RESOURCES = RESOURCE_GROUPS.flatMap((g) => g.resources);

type Matrix = Record<string, Record<ActionKey, boolean>>;

const emptyMatrix = (): Matrix =>
  Object.fromEntries(ALL_RESOURCES.map((r) => [r.key, { create: false, read: false, update: false, delete: false } as Record<ActionKey, boolean>]));

const buildMatrix = (permissions: permissionApi.ResourcePermission[] = []): Matrix => {
  const m = emptyMatrix();
  for (const p of permissions) {
    if (m[p.resource]) {
      for (const a of p.actions) {
        if ((ACTIONS as readonly string[]).includes(a)) m[p.resource][a as ActionKey] = true;
      }
    }
  }
  return m;
};

const matrixToPermissions = (m: Matrix): permissionApi.ResourcePermission[] =>
  ALL_RESOURCES.map((r) => ({ resource: r.key, actions: ACTIONS.filter((a) => m[r.key][a]) })).filter((p) => p.actions.length > 0);

interface Props {
  user: User;
  onClose: () => void;
}

export const AssignPermissionsModal: React.FC<Props> = ({ user, onClose }) => {
  const [matrix, setMatrix] = useState<Matrix>(emptyMatrix());
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [applyingDefaults, setApplyingDefaults] = useState(false);
  const [togglingActive, setTogglingActive] = useState(false);

  const { data: permData, isLoading, refetch } = useQuery({
    queryKey: ['permission', user._id],
    queryFn: () => permissionApi.getPermissionForUser(user._id),
  });

  useEffect(() => {
    if (permData !== undefined) {
      setMatrix(buildMatrix(permData?.permissions ?? []));
      setDirty(false);
    }
  }, [permData]);

  const toggle = (resource: string, action: ActionKey, value: boolean) => {
    setMatrix((m) => ({ ...m, [resource]: { ...m[resource], [action]: value } }));
    setDirty(true);
  };

  const toggleRow = (resource: string, value: boolean) => {
    setMatrix((m) => ({ ...m, [resource]: { create: value, read: value, update: value, delete: value } }));
    setDirty(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const permissions = matrixToPermissions(matrix);
      if (permData) {
        await permissionApi.updatePermission(permData._id, { permissions });
      } else {
        await permissionApi.createPermission({ userId: user._id, role: user.role, permissions });
      }
      toast.success('Permissions saved');
      setDirty(false);
      refetch();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not save permissions.'));
    } finally {
      setSaving(false);
    }
  };

  const handleApplyDefaults = async () => {
    setApplyingDefaults(true);
    try {
      await permissionApi.applyDefaultPermissions(user._id, user.role);
      toast.success(`Defaults applied for ${ROLE_LABELS[user.role]}`);
      refetch();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not apply defaults.'));
    } finally {
      setApplyingDefaults(false);
    }
  };

  const handleToggleActive = async () => {
    if (!permData) return;
    setTogglingActive(true);
    try {
      await permissionApi.togglePermissionActive(permData._id);
      toast.success(permData.isActive ? 'Permissions suspended' : 'Permissions re-enabled');
      refetch();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not update status.'));
    } finally {
      setTogglingActive(false);
    }
  };

  const isSuspended = permData ? !permData.isActive : false;

  return (
    <Modal
      title={`Assign Permissions — ${user.name}`}
      onClose={onClose}
      widthClass="max-w-3xl"
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose}>Close</Button>
          <Button size="sm" icon={Save} onClick={handleSave} loading={saving} disabled={!dirty}>
            Save Permissions
          </Button>
        </>
      }
    >
      {isLoading ? (
        <div className="flex items-center justify-center py-16 gap-2 text-slate-400 text-sm">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading permissions…
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2">
              {permData ? (
                <Badge tone={permData.isActive ? 'emerald' : 'rose'}>{permData.isActive ? 'Active' : 'Suspended'}</Badge>
              ) : (
                <Badge tone="slate">No custom permissions yet — using role defaults</Badge>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Button variant="secondary" size="sm" icon={Zap} onClick={handleApplyDefaults} loading={applyingDefaults}>
                Apply {ROLE_LABELS[user.role]} Defaults
              </Button>
              {permData && (
                <Button
                  variant="secondary"
                  size="sm"
                  icon={permData.isActive ? Lock : LockOpen}
                  onClick={handleToggleActive}
                  loading={togglingActive}
                >
                  {permData.isActive ? 'Suspend' : 'Re-enable'}
                </Button>
              )}
            </div>
          </div>

          {isSuspended && (
            <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-lg text-rose-600 text-xs">
              Permissions are suspended — this user cannot access any resource regardless of the matrix below.
            </div>
          )}

          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-sm min-w-[560px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="text-left px-3 py-2.5 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">Resource</th>
                  {ACTIONS.map((a) => (
                    <th key={a} className="px-2 py-2.5 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider text-center">
                      {ACTION_LABELS[a]}
                    </th>
                  ))}
                  <th className="px-2 py-2.5 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider text-center">All</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {RESOURCE_GROUPS.map((group) => (
                  <React.Fragment key={group.label}>
                    <tr className="bg-slate-50/60">
                      <td colSpan={ACTIONS.length + 2} className="px-3 py-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                        {group.label}
                      </td>
                    </tr>
                    {group.resources.map((r) => {
                      const row = matrix[r.key];
                      const allChecked = ACTIONS.every((a) => row[a]);
                      return (
                        <tr key={r.key} className="hover:bg-slate-50/60">
                          <td className="px-3 py-2 font-semibold text-slate-700">{r.label}</td>
                          {ACTIONS.map((a) => (
                            <td key={a} className="px-2 py-2 text-center">
                              <input
                                type="checkbox"
                                checked={row[a]}
                                onChange={(e) => toggle(r.key, a, e.target.checked)}
                                disabled={isSuspended}
                                className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                              />
                            </td>
                          ))}
                          <td className="px-2 py-2 text-center">
                            <input
                              type="checkbox"
                              checked={allChecked}
                              onChange={(e) => toggleRow(r.key, e.target.checked)}
                              disabled={isSuspended}
                              className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </Modal>
  );
};

export default AssignPermissionsModal;
