import React, { useState } from 'react';
import { Modal } from '@/shared/ui/Modal';
import { Button } from '@/shared/ui/Button';
import { FormField } from '@/shared/ui/Field';
import { PasswordInput } from '@/shared/ui/PasswordInput';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { toast } from '@/shared/stores/toastStore';
import type { User } from '@/shared/types';
import * as userApi from '../api/user.api';

interface Props {
  user: User;
  onClose: () => void;
}

/** Admin-initiated password reset — for when an employee forgets their
 *  password and can't complete the self-service OTP flow themselves (that
 *  one needs their own email access; this is the "just set it for them"
 *  fallback an Owner/Admin can use directly). */
export const ResetPasswordModal: React.FC<Props> = ({ user, onClose }) => {
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setError('');
    setSaving(true);
    try {
      await userApi.resetUserPassword(user._id, newPassword);
      toast.success(`Password reset for ${user.name}`);
      onClose();
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not reset password.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={`Reset Password — ${user.name}`}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button size="sm" onClick={handleSubmit} loading={saving}>Set New Password</Button>
        </>
      }
    >
      <div className="space-y-3">
        <p className="text-xs text-slate-500">
          This immediately replaces {user.name}'s password. Share the new one with them directly — it isn't emailed automatically.
        </p>
        <FormField label="New Password" required>
          <PasswordInput required minLength={6} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="At least 6 characters" />
        </FormField>
        {error && <div className="p-2.5 bg-red-50 border border-red-200 rounded-lg text-red-600 text-xs">{error}</div>}
      </div>
    </Modal>
  );
};

export default ResetPasswordModal;
