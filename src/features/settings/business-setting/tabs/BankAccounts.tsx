import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { BankEntityModel } from '@/shared/types';
import { BankDetails } from '@/shared/components/bank/BankDetails';
import { businessQueryOptions } from './BusinessInformation';

export const BankAccounts: React.FC = () => {
  const { data: business, isLoading } = useQuery(businessQueryOptions);

  if (isLoading && !business) return <div className="text-sm text-slate-400 py-10 text-center">Loading…</div>;
  if (!business) return null;

  return (
    <BankDetails
      entityId={business._id}
      entityModel={BankEntityModel.BUSINESS}
      title="Bank Accounts"
      subtitle="Bank accounts & UPI for customer settlements and invoice payment info"
    />
  );
};

export default BankAccounts;
