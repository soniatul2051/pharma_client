import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CreditCard, Landmark, Pencil, Plus, Shield, Smartphone, Star, Trash2 } from 'lucide-react';
import { PageHeader } from '@/shared/ui/PageHeader';
import { Button } from '@/shared/ui/Button';
import { Badge, type BadgeTone } from '@/shared/ui/Badge';
import { EmptyState } from '@/shared/ui/EmptyState';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { toast } from '@/shared/stores/toastStore';
import { BankVerificationStatus, type BankAccount, type BankEntityModel } from '@/shared/types';
import * as bankApi from '@/features/settings/api/bank.api';
import { BankFormPanel } from './BankFormPanel';

const VERIFY_TONE: Record<BankVerificationStatus, BadgeTone> = {
  [BankVerificationStatus.UNVERIFIED]: 'slate',
  [BankVerificationStatus.PENDING]: 'amber',
  [BankVerificationStatus.VERIFIED]: 'emerald',
  [BankVerificationStatus.FAILED]: 'rose',
};

function AccountCard({
  account, onEdit, onDelete, onSetPrimary,
}: {
  account: BankAccount; onEdit: () => void; onDelete: () => void; onSetPrimary: () => void;
}) {
  const [confirmDelete, setConfirmDelete] = useState(false);

  return (
    <div className={`relative rounded-2xl border p-5 space-y-3 ${account.isPrimary ? 'border-indigo-200 bg-indigo-50/40' : 'border-slate-200 bg-white'}`}>
      {account.isPrimary && (
        <span className="absolute top-4 right-4 inline-flex items-center gap-1 rounded-full bg-indigo-600 px-2.5 py-0.5 text-[10px] font-bold text-white">
          <Star className="h-2.5 w-2.5" fill="currentColor" /> Primary
        </span>
      )}

      <div className="flex items-start gap-3 pr-20">
        <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-sm font-extrabold ${account.isPrimary ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-500'}`}>
          {account.bankName ? account.bankName.slice(0, 2).toUpperCase() : <CreditCard className="h-5 w-5" />}
        </div>
        <div className="min-w-0">
          <p className="text-sm font-bold text-slate-900 truncate">{account.bankName ?? 'Bank Account'}</p>
          <p className="text-xs text-slate-400 mt-0.5 truncate">{account.accountHolderName ?? '—'}</p>
          <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
            {account.accountType && <Badge tone="slate">{account.accountType}</Badge>}
            <Badge tone={VERIFY_TONE[account.verificationStatus]}>{account.verificationStatus}</Badge>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-xs pt-1">
        {account.accountNumber && (
          <div>
            <p className="text-slate-400 mb-0.5">Account No.</p>
            <p className="font-mono font-semibold text-slate-700 tracking-wider">{account.accountNumber}</p>
          </div>
        )}
        {account.ifscCode && (
          <div>
            <p className="text-slate-400 mb-0.5">IFSC Code</p>
            <p className="font-mono font-semibold text-slate-700">{account.ifscCode}</p>
          </div>
        )}
        {account.upiId && (
          <div className="col-span-2">
            <p className="text-slate-400 mb-0.5 flex items-center gap-1"><Smartphone className="h-2.5 w-2.5" /> UPI ID</p>
            <p className="text-slate-700">{account.upiId}</p>
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 border-t border-slate-100 pt-3">
        {!account.isPrimary && (
          <button type="button" onClick={onSetPrimary} className="flex-1 flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50">
            <Star className="h-3 w-3" /> Set as Primary
          </button>
        )}
        <button type="button" onClick={onEdit} className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50">
          <Pencil className="h-3 w-3" /> Edit
        </button>
        {confirmDelete ? (
          <div className="flex items-center gap-1.5 ml-auto">
            <button type="button" onClick={onDelete} className="rounded-lg bg-rose-600 px-2 py-1.5 text-[11px] font-semibold text-white">Delete</button>
            <button type="button" onClick={() => setConfirmDelete(false)} className="rounded-lg border border-slate-200 px-2 py-1.5 text-[11px] font-semibold text-slate-500">Cancel</button>
          </div>
        ) : (
          <button type="button" onClick={() => setConfirmDelete(true)} className="flex items-center gap-1.5 rounded-lg border border-rose-100 px-3 py-1.5 text-xs font-semibold text-rose-500 hover:bg-rose-50">
            <Trash2 className="h-3 w-3" /> Remove
          </button>
        )}
      </div>
    </div>
  );
}

interface Props {
  entityId: string;
  entityModel: BankEntityModel;
  title?: string;
  subtitle?: string;
}

export const BankDetails: React.FC<Props> = ({ entityId, entityModel, title = 'Bank Accounts', subtitle = 'Linked bank accounts for payment settlement' }) => {
  const queryClient = useQueryClient();
  const [panelOpen, setPanelOpen] = useState(false);
  const [editing, setEditing] = useState<BankAccount | null>(null);
  const [formError, setFormError] = useState('');

  const queryKey = ['bank-accounts', entityModel, entityId];
  const { data, isLoading } = useQuery({
    queryKey,
    queryFn: () => bankApi.listBankAccountsByEntity(entityId),
    enabled: !!entityId,
  });
  const accounts = data?.docs ?? [];
  const invalidate = () => queryClient.invalidateQueries({ queryKey });

  const createMut = useMutation({
    mutationFn: (payload: bankApi.BankAccountInput) => bankApi.createBankAccount({ ...payload, entityId, entityModel }),
    onSuccess: () => { invalidate(); setPanelOpen(false); setFormError(''); toast.success('Bank account added.'); },
    onError: (err) => setFormError(apiErrorMessage(err, 'Could not add account.')),
  });

  const updateMut = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: bankApi.BankAccountInput }) => bankApi.updateBankAccount(id, payload),
    onSuccess: () => { invalidate(); setPanelOpen(false); setEditing(null); setFormError(''); toast.success('Account updated.'); },
    onError: (err) => setFormError(apiErrorMessage(err, 'Could not update account.')),
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => bankApi.deleteBankAccount(id),
    onSuccess: () => { invalidate(); toast.success('Account removed.'); },
    onError: (err) => toast.error(apiErrorMessage(err, 'Could not remove account.')),
  });

  const setPrimaryMut = useMutation({
    mutationFn: (id: string) => bankApi.updateBankAccount(id, { isPrimary: true }),
    onSuccess: () => { invalidate(); toast.success('Primary account updated.'); },
    onError: (err) => toast.error(apiErrorMessage(err, 'Could not update.')),
  });

  const openAdd = () => { setEditing(null); setFormError(''); setPanelOpen(true); };
  const openEdit = (account: BankAccount) => { setEditing(account); setFormError(''); setPanelOpen(true); };
  const handleSave = (values: bankApi.BankAccountInput) => {
    if (editing) updateMut.mutate({ id: editing._id, payload: values });
    else createMut.mutate(values);
  };
  const saving = createMut.isPending || updateMut.isPending;
  const primary = accounts.find((a) => a.isPrimary);

  return (
    <div className="space-y-5">
      <PageHeader title={title} subtitle={subtitle} actions={<Button icon={Plus} onClick={openAdd}>Add Account</Button>} />

      {!isLoading && accounts.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 text-center">
            <p className="text-2xl font-extrabold text-slate-900">{accounts.length}</p>
            <p className="text-xs text-slate-400 mt-0.5">Total Accounts</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 text-center">
            <p className="text-2xl font-extrabold text-emerald-600">{accounts.filter((a) => a.verificationStatus === BankVerificationStatus.VERIFIED).length}</p>
            <p className="text-xs text-slate-400 mt-0.5">Verified</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 text-center">
            <p className="flex items-center justify-center gap-1.5 text-sm font-bold text-indigo-600 mt-1">
              <Shield className="h-3.5 w-3.5" /> {primary?.bankName ?? '—'}
            </p>
            <p className="text-xs text-slate-400 mt-0.5">Primary Bank</p>
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="grid sm:grid-cols-2 gap-4">
          {[0, 1].map((i) => <div key={i} className="h-52 rounded-2xl bg-slate-100 animate-pulse" />)}
        </div>
      ) : accounts.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm">
          <EmptyState
            icon={Landmark}
            title="No bank accounts linked"
            message="Add a bank account to manage payment & settlement details."
            action={<Button size="sm" icon={Plus} onClick={openAdd}>Add First Account</Button>}
          />
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          {accounts.map((account) => (
            <AccountCard
              key={account._id}
              account={account}
              onEdit={() => openEdit(account)}
              onDelete={() => deleteMut.mutate(account._id)}
              onSetPrimary={() => setPrimaryMut.mutate(account._id)}
            />
          ))}
        </div>
      )}

      {panelOpen && (
        <BankFormPanel
          key={editing?._id ?? 'new'}
          editing={editing}
          onClose={() => { setPanelOpen(false); setEditing(null); setFormError(''); }}
          onSave={handleSave}
          saving={saving}
          error={formError}
        />
      )}
    </div>
  );
};

export default BankDetails;
