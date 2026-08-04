import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Star, Pencil, Trash2, Eye, EyeOff, FileText } from 'lucide-react';
import { PageHeader } from '@/shared/ui/PageHeader';
import { Button } from '@/shared/ui/Button';
import { Badge } from '@/shared/ui/Badge';
import { SearchInput } from '@/shared/ui/SearchInput';
import { Modal } from '@/shared/ui/Modal';
import { EmptyState } from '@/shared/ui/EmptyState';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { toast } from '@/shared/stores/toastStore';
import { TermsType, type Terms } from '@/shared/types';
import * as termsApi from '../../api/terms.api';
import { TermsFormDrawer } from './TermsFormDrawer';

const TYPE_LABELS: Record<TermsType, string> = {
  [TermsType.GENERAL]: 'General',
  [TermsType.SALE]: 'Sale',
  [TermsType.QUOTATION]: 'Quotation',
  [TermsType.CUSTOM]: 'Custom',
};

function TermsCard({ terms, onEdit, onPreview, onDelete, onSetDefault, onToggleActive }: {
  terms: Terms; onEdit: () => void; onPreview: () => void; onDelete: () => void; onSetDefault: () => void; onToggleActive: () => void;
}) {
  const plain = terms.content
    .replace(/<(.|\n)*?>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
  const preview = plain.length > 140 ? `${plain.slice(0, 140)}…` : plain;
  return (
    <div className={`bg-white rounded-2xl border shadow-sm p-4 space-y-3 ${!terms.isActive ? 'opacity-60' : ''} ${terms.isDefault ? 'border-amber-300' : 'border-slate-200'}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <Badge tone="indigo">{TYPE_LABELS[terms.type]}</Badge>
            {terms.isDefault && <Star className="h-3 w-3 text-amber-400 fill-amber-400" />}
            {!terms.isActive && <Badge tone="rose">Inactive</Badge>}
          </div>
          <h3 className="text-sm font-bold text-slate-900 mt-1.5 truncate">{terms.title}</h3>
          <p className="text-xs text-slate-400 mt-1 leading-relaxed line-clamp-2">{preview}</p>
        </div>
      </div>
      <div className="flex items-center justify-between pt-2 border-t border-slate-100">
        <span className="text-[10px] font-mono text-slate-400">v{terms.version}</span>
        <div className="flex items-center gap-1">
          <button onClick={onPreview} title="Preview" className="h-7 w-7 rounded-lg bg-slate-50 text-slate-500 flex items-center justify-center"><Eye className="h-3.5 w-3.5" /></button>
          {!terms.isDefault && (
            <button onClick={onSetDefault} title="Set as default" className="h-7 w-7 rounded-lg bg-amber-50 text-amber-500 flex items-center justify-center"><Star className="h-3.5 w-3.5" /></button>
          )}
          <button onClick={onToggleActive} title={terms.isActive ? 'Deactivate' : 'Activate'} className="h-7 w-7 rounded-lg bg-slate-50 text-slate-500 flex items-center justify-center">
            {terms.isActive ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          </button>
          <button onClick={onEdit} className="h-7 w-7 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center"><Pencil className="h-3.5 w-3.5" /></button>
          <button onClick={onDelete} className="h-7 w-7 rounded-lg bg-red-50 text-red-500 flex items-center justify-center"><Trash2 className="h-3.5 w-3.5" /></button>
        </div>
      </div>
    </div>
  );
}

export const TermsPolicies: React.FC = () => {
  const queryClient = useQueryClient();
  const [activeType, setActiveType] = useState<TermsType | 'ALL'>('ALL');
  const [search, setSearch] = useState('');
  const [drawer, setDrawer] = useState<{ mode: 'create' } | { mode: 'edit'; terms: Terms } | null>(null);
  const [previewTarget, setPreviewTarget] = useState<Terms | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Terms | null>(null);
  const [deleting, setDeleting] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['terms-list', activeType, search],
    queryFn: () => termsApi.listTerms({ type: activeType, search: search || undefined }),
  });

  const terms = data?.docs ?? [];
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['terms-list'] });

  const setDefaultMutation = useMutation({
    mutationFn: (id: string) => termsApi.setDefaultTerms(id),
    onSuccess: () => { toast.success('Set as default.'); invalidate(); },
    onError: (err) => toast.error(apiErrorMessage(err)),
  });

  const toggleActiveMutation = useMutation({
    mutationFn: (id: string) => termsApi.toggleActiveTerms(id),
    onSuccess: () => { toast.success('Updated.'); invalidate(); },
    onError: (err) => toast.error(apiErrorMessage(err)),
  });

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await termsApi.deleteTerms(deleteTarget._id);
      toast.success('Terms deleted.');
      invalidate();
      setDeleteTarget(null);
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Terms & Policies"
        subtitle="Manage legal text shown on sale invoices, quotations & general documents"
        actions={<Button icon={Plus} onClick={() => setDrawer({ mode: 'create' })}>New Terms</Button>}
      />

      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl overflow-x-auto shrink-0">
          {(['ALL', ...Object.values(TermsType)] as (TermsType | 'ALL')[]).map((t) => (
            <button
              key={t} onClick={() => setActiveType(t)}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap transition-colors ${activeType === t ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'}`}
            >
              {t === 'ALL' ? 'All' : TYPE_LABELS[t as TermsType]}
            </button>
          ))}
        </div>
        <SearchInput value={search} onChange={setSearch} placeholder="Search by title…" />
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-40 rounded-2xl bg-slate-100 animate-pulse" />)}
        </div>
      ) : terms.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm">
          <EmptyState icon={FileText} title="No terms yet" message="Create your first terms & conditions document." />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {terms.map((t) => (
            <TermsCard
              key={t._id}
              terms={t}
              onEdit={() => setDrawer({ mode: 'edit', terms: t })}
              onPreview={() => setPreviewTarget(t)}
              onDelete={() => setDeleteTarget(t)}
              onSetDefault={() => setDefaultMutation.mutate(t._id)}
              onToggleActive={() => toggleActiveMutation.mutate(t._id)}
            />
          ))}
        </div>
      )}

      {drawer && (
        <TermsFormDrawer
          existing={drawer.mode === 'edit' ? drawer.terms : null}
          defaultType={activeType !== 'ALL' ? activeType : undefined}
          onClose={() => setDrawer(null)}
          onSaved={() => { setDrawer(null); invalidate(); }}
        />
      )}

      {previewTarget && (
        <Modal title={previewTarget.title} onClose={() => setPreviewTarget(null)}>
          <p className="text-xs text-slate-400 mb-3">{TYPE_LABELS[previewTarget.type]} · v{previewTarget.version}</p>
          <div className="rq-content" dangerouslySetInnerHTML={{ __html: previewTarget.content }} />
        </Modal>
      )}

      {deleteTarget && (
        <ConfirmDialog
          title="Delete Terms?"
          message={`"${deleteTarget.title}" will be permanently deleted.`}
          confirmLabel="Delete"
          loading={deleting}
          onConfirm={handleDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </div>
  );
};

export default TermsPolicies;
