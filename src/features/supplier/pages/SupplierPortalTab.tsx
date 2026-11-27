import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { UserPlus, KeyRound, Power, CheckCircle2, XCircle } from 'lucide-react';
import { Button } from '@/shared/ui/Button';
import { Modal } from '@/shared/ui/Modal';
import { FormField, Input } from '@/shared/ui/Field';
import { Badge } from '@/shared/ui/Badge';
import { EmptyState } from '@/shared/ui/EmptyState';
import { PasswordInput } from '@/shared/ui/PasswordInput';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { toast } from '@/shared/stores/toastStore';
import * as supplierApi from '../api/supplier.api';

const currency = (n: number) => `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
const inputCls = 'w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-800 placeholder-slate-400 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 outline-none transition-colors';

// FR-6.7: staff-side view of a supplier's self-service portal — create/reset
// their login, and review invoices they've submitted through it.
export const SupplierPortalTab: React.FC<{ supplierId: string }> = ({ supplierId }) => {
  const queryClient = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [showReset, setShowReset] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [reviewingId, setReviewingId] = useState<string | null>(null);

  const { data: portalUser, refetch: refetchPortalUser } = useQuery({
    queryKey: ['supplier-portal-user', supplierId],
    queryFn: () => supplierApi.getPortalUser(supplierId),
  });

  const { data: invoices, isLoading: invoicesLoading } = useQuery({
    queryKey: ['supplier-invoices', supplierId],
    queryFn: () => supplierApi.listSupplierInvoices(supplierId),
  });

  const handleToggleActive = async () => {
    if (!portalUser) return;
    setToggling(true);
    try {
      await supplierApi.updatePortalUser(supplierId, { isActive: !portalUser.isActive });
      toast.success(portalUser.isActive ? 'Portal login deactivated' : 'Portal login reactivated');
      refetchPortalUser();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not update portal login.'));
    } finally {
      setToggling(false);
    }
  };

  const handleReview = async (invoiceId: string, status: 'acknowledged' | 'disputed') => {
    setReviewingId(invoiceId);
    try {
      await supplierApi.reviewSupplierInvoice(supplierId, invoiceId, status);
      toast.success(`Invoice marked as ${status}`);
      queryClient.invalidateQueries({ queryKey: ['supplier-invoices', supplierId] });
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not update invoice status.'));
    } finally {
      setReviewingId(null);
    }
  };

  const statusTone = (status: string) => (status === 'acknowledged' ? 'emerald' : status === 'disputed' ? 'rose' : 'amber');

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-4">
        <div className="text-[10.5px] font-bold text-slate-400 uppercase tracking-wider mb-3">Self-Service Portal Login</div>
        {!portalUser ? (
          <div className="flex items-center justify-between">
            <p className="text-xs text-slate-500 max-w-sm">This supplier doesn't have portal access yet. Create a login so they can view their POs, submit invoices, and track payment status themselves.</p>
            <Button size="sm" icon={UserPlus} onClick={() => setShowCreate(true)}>Create Login</Button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-sm font-semibold text-slate-800 truncate">{portalUser.name}</div>
              <div className="text-xs text-slate-500 truncate">{portalUser.email}</div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                {portalUser.lastLoginAt ? `Last login ${new Date(portalUser.lastLoginAt).toLocaleDateString('en-IN')}` : 'Never logged in yet'}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge tone={portalUser.isActive ? 'emerald' : 'slate'}>{portalUser.isActive ? 'Active' : 'Deactivated'}</Badge>
              <Button variant="secondary" size="sm" icon={KeyRound} onClick={() => setShowReset(true)}>Reset Password</Button>
              <Button variant="secondary" size="sm" icon={Power} loading={toggling} onClick={handleToggleActive}>
                {portalUser.isActive ? 'Deactivate' : 'Reactivate'}
              </Button>
            </div>
          </div>
        )}
      </div>

      <div>
        <div className="text-[10.5px] font-bold text-slate-400 uppercase tracking-wider mb-2">Invoices Submitted Via Portal</div>
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  {['Invoice No', 'PO', 'Amount', 'Submitted', 'Status', ''].map((h) => (
                    <th key={h} className="text-left px-3 py-2.5 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {invoicesLoading ? (
                  <tr><td colSpan={6} className="px-3 py-8 text-center text-xs text-slate-400">Loading…</td></tr>
                ) : !invoices || invoices.length === 0 ? (
                  <tr><td colSpan={6} className="px-3 py-8"><EmptyState title="No invoices submitted" message="Invoices this supplier submits via the portal will appear here." /></td></tr>
                ) : (
                  invoices.map((inv) => (
                    <tr key={inv._id} className="hover:bg-slate-50/60">
                      <td className="px-3 py-2.5 font-semibold text-slate-700">{inv.invoiceNumber}</td>
                      <td className="px-3 py-2.5 text-slate-600">{typeof inv.purchaseOrderId === 'object' ? inv.purchaseOrderId.poNumber : '—'}</td>
                      <td className="px-3 py-2.5 text-slate-600">{currency(inv.amount)}</td>
                      <td className="px-3 py-2.5 text-slate-500">{new Date(inv.createdAt).toLocaleDateString('en-IN')}</td>
                      <td className="px-3 py-2.5"><Badge tone={statusTone(inv.status)}>{inv.status}</Badge></td>
                      <td className="px-3 py-2.5">
                        {inv.status === 'submitted' && (
                          <div className="flex items-center gap-2">
                            <button disabled={reviewingId === inv._id} onClick={() => handleReview(inv._id, 'acknowledged')} className="text-emerald-600 hover:text-emerald-700 disabled:opacity-50" title="Acknowledge">
                              <CheckCircle2 className="h-4 w-4" />
                            </button>
                            <button disabled={reviewingId === inv._id} onClick={() => handleReview(inv._id, 'disputed')} className="text-rose-600 hover:text-rose-700 disabled:opacity-50" title="Dispute">
                              <XCircle className="h-4 w-4" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {showCreate && (
        <CreatePortalLoginModal
          supplierId={supplierId}
          onClose={() => setShowCreate(false)}
          onCreated={() => { setShowCreate(false); refetchPortalUser(); }}
        />
      )}
      {showReset && portalUser && (
        <ResetPasswordModal
          supplierId={supplierId}
          onClose={() => setShowReset(false)}
          onReset={() => setShowReset(false)}
        />
      )}
    </div>
  );
};

const CreatePortalLoginModal: React.FC<{ supplierId: string; onClose: () => void; onCreated: () => void }> = ({ supplierId, onClose, onCreated }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    if (!name || !email || password.length < 6) { setError('Name, email, and a password (6+ characters) are required.'); return; }
    setError('');
    setSaving(true);
    try {
      await supplierApi.createPortalUser(supplierId, { name, email, password });
      toast.success('Portal login created');
      onCreated();
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not create portal login.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title="Create Portal Login"
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button size="sm" onClick={handleSubmit} loading={saving}>Create Login</Button>
        </>
      }
    >
      <div className="space-y-3.5">
        {error && <div className="p-2.5 bg-red-50 border border-red-200 rounded-lg text-red-600 text-xs">{error}</div>}
        <FormField label="Contact Name" required>
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Who will log in" />
        </FormField>
        <FormField label="Email" required>
          <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="supplier@example.com" />
        </FormField>
        <FormField label="Temporary Password" required>
          <PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 6 characters" className={inputCls} />
        </FormField>
        <p className="text-[11px] text-slate-400">Share these credentials with the supplier directly — they can log in at /supplier-portal.</p>
      </div>
    </Modal>
  );
};

const ResetPasswordModal: React.FC<{ supplierId: string; onClose: () => void; onReset: () => void }> = ({ supplierId, onClose, onReset }) => {
  const [password, setPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    if (password.length < 6) { setError('Password must be at least 6 characters.'); return; }
    setError('');
    setSaving(true);
    try {
      await supplierApi.updatePortalUser(supplierId, { password });
      toast.success('Password reset');
      onReset();
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not reset password.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title="Reset Portal Password"
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button size="sm" onClick={handleSubmit} loading={saving}>Reset Password</Button>
        </>
      }
    >
      <div className="space-y-3.5">
        {error && <div className="p-2.5 bg-red-50 border border-red-200 rounded-lg text-red-600 text-xs">{error}</div>}
        <FormField label="New Password" required>
          <PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 6 characters" className={inputCls} />
        </FormField>
      </div>
    </Modal>
  );
};

export default SupplierPortalTab;
