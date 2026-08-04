import React, { useState } from 'react';
import ReactQuill from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';
import { Drawer } from '@/shared/ui/Drawer';
import { Button } from '@/shared/ui/Button';
import { FormField, Input, Select } from '@/shared/ui/Field';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { toast } from '@/shared/stores/toastStore';
import { TermsType, type Terms } from '@/shared/types';
import * as termsApi from '../../api/terms.api';

const EDITOR_MODULES = {
  toolbar: [
    ['bold', 'italic', 'underline', 'strike'],
    [{ list: 'ordered' }, { list: 'bullet' }],
    [{ indent: '-1' }, { indent: '+1' }],
    [{ color: [] }, { background: [] }],
    ['link'],
    [{ align: [] }],
    ['clean'],
  ],
};

const TYPE_LABELS: Record<TermsType, string> = {
  [TermsType.GENERAL]: 'General',
  [TermsType.SALE]: 'Sale',
  [TermsType.QUOTATION]: 'Quotation',
  [TermsType.CUSTOM]: 'Custom',
};

interface Props {
  existing?: Terms | null;
  defaultType?: TermsType;
  onClose: () => void;
  onSaved: () => void;
}

export const TermsFormDrawer: React.FC<Props> = ({ existing, defaultType, onClose, onSaved }) => {
  const isEdit = !!existing;
  const [title, setTitle] = useState(existing?.title ?? '');
  const [type, setType] = useState<TermsType>(existing?.type ?? defaultType ?? TermsType.GENERAL);
  const [content, setContent] = useState(existing?.content ?? '');
  const [isDefault, setIsDefault] = useState(existing?.isDefault ?? false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return setError('Title is required.');
    if (!content.replace(/<(.|\n)*?>/g, '').trim()) return setError('Content is required.');
    setError('');
    setSaving(true);
    try {
      if (isEdit) {
        await termsApi.updateTerms(existing!._id, { title, type, content, isDefault });
        toast.success('Terms updated.');
      } else {
        await termsApi.createTerms({ title, type, content, isDefault });
        toast.success('Terms created.');
      }
      onSaved();
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not save terms.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Drawer
      title={isEdit ? `Edit Terms — v${existing!.version}` : 'New Terms & Conditions'}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button size="sm" onClick={handleSubmit} loading={saving}>{isEdit ? 'Save Changes' : 'Create Terms'}</Button>
        </>
      }
    >
      {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-xs">{error}</div>}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex gap-3">
          <div className="flex-1">
            <FormField label="Title" required>
              <Input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Standard Sale Terms" />
            </FormField>
          </div>
          <div className="w-40 shrink-0">
            <FormField label="Type" required>
              <Select value={type} onChange={(e) => setType(e.target.value as TermsType)}>
                {Object.values(TermsType).map((t) => <option key={t} value={t}>{TYPE_LABELS[t]}</option>)}
              </Select>
            </FormField>
          </div>
        </div>

        <label className="flex items-center gap-2.5 cursor-pointer">
          <input type="checkbox" checked={isDefault} onChange={(e) => setIsDefault(e.target.checked)} className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600" />
          <div>
            <p className="text-xs font-bold text-slate-700">Set as Default</p>
            <p className="text-[10px] text-slate-400">Auto-applied to new {TYPE_LABELS[type]} documents</p>
          </div>
        </label>

        <FormField label="Content" required>
          <div className="rq-editor">
            <ReactQuill theme="snow" value={content} onChange={setContent} modules={EDITOR_MODULES} placeholder="Enter your terms and conditions here…" />
          </div>
        </FormField>
      </form>
    </Drawer>
  );
};

export default TermsFormDrawer;
