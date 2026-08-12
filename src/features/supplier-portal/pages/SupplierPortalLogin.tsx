import React, { useState } from 'react';
import { Truck } from 'lucide-react';
import { Button } from '@/shared/ui/Button';
import { FormField, Input } from '@/shared/ui/Field';
import { PasswordInput } from '@/shared/ui/PasswordInput';
import * as supplierPortalApi from '../api/supplierPortal.api';
import { setStoredSupplierToken, supplierPortalErrorMessage } from '../api/supplierPortalClient';
import { useSupplierPortalStore } from '../store/supplierPortalStore';

export const SupplierPortalLogin: React.FC = () => {
  const setSupplierUser = useSupplierPortalStore((s) => s.setSupplierUser);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const result = await supplierPortalApi.login(email, password);
      setStoredSupplierToken(result.accessToken);
      setSupplierUser(result.supplierUser);
    } catch (err) {
      setError(supplierPortalErrorMessage(err, 'Invalid email or password.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-6 font-sans">
      <div className="w-full max-w-sm bg-white rounded-2xl shadow-xl border border-slate-200 p-7">
        <div className="flex flex-col items-center mb-6">
          <div className="h-12 w-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center mb-3">
            <Truck className="h-6 w-6" />
          </div>
          <h1 className="text-lg font-bold text-slate-800">Supplier Portal</h1>
          <p className="text-xs text-slate-500 mt-1 text-center">
            View your purchase orders, submit invoices, and track payment status.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {error && <div className="p-2.5 bg-red-50 border border-red-200 rounded-lg text-red-600 text-xs">{error}</div>}
          <FormField label="Email" required>
            <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@supplier.com" autoFocus />
          </FormField>
          <FormField label="Password" required>
            <PasswordInput
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-800 placeholder-slate-400 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 outline-none transition-colors"
            />
          </FormField>
          <Button type="submit" className="w-full" loading={loading}>Sign In</Button>
        </form>

        <p className="text-[11px] text-slate-400 text-center mt-5">
          Don't have portal access? Contact the pharmacy you supply to.
        </p>
      </div>
    </div>
  );
};

export default SupplierPortalLogin;
