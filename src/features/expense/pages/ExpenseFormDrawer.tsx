import React, { useState } from 'react';
import { Drawer } from '@/shared/ui/Drawer';
import { Button } from '@/shared/ui/Button';
import { FormField, Input, Select } from '@/shared/ui/Field';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { toast } from '@/shared/stores/toastStore';
import { useSessionStore } from '@/features/auth/store/sessionStore';
import { ExpenseCategory, EXPENSE_CATEGORY_LABELS } from '@/shared/types';
import * as expenseApi from '../api/expense.api';

export const ExpenseFormDrawer: React.FC<{ onClose: () => void; onSaved: () => void }> = ({ onClose, onSaved }) => {
  const activeBranchId = useSessionStore((s) => s.activeBranchId);
  const [category, setCategory] = useState<ExpenseCategory>(ExpenseCategory.MISC);
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState(0);
  const [date, setDate] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBranchId) { setError('No active branch selected.'); return; }
    setError('');
    setSaving(true);
    try {
      await expenseApi.createExpense({ branchId: activeBranchId, category, description, amount, date: date || undefined });
      toast.success('Expense recorded');
      onSaved();
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not record expense.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Drawer
      title="Record Expense"
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button size="sm" onClick={handleSubmit} loading={saving}>Record Expense</Button>
        </>
      }
    >
      {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-xs">{error}</div>}
      <form onSubmit={handleSubmit} className="space-y-4">
        <FormField label="Category" required>
          <Select value={category} onChange={(e) => setCategory(e.target.value as ExpenseCategory)}>
            {Object.values(ExpenseCategory).map((c) => <option key={c} value={c}>{EXPENSE_CATEGORY_LABELS[c]}</option>)}
          </Select>
        </FormField>
        <FormField label="Description" required>
          <Input required value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Monthly shop rent" />
        </FormField>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FormField label="Amount" required>
            <Input type="number" min={0.01} step={0.01} required value={amount} onChange={(e) => setAmount(Number(e.target.value))} />
          </FormField>
          <FormField label="Date" hint="Defaults to today">
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </FormField>
        </div>
      </form>
    </Drawer>
  );
};

export default ExpenseFormDrawer;
