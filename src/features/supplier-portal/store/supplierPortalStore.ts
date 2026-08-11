import { create } from 'zustand';
import type { SupplierPortalUser } from '../api/supplierPortal.api';

interface SupplierPortalState {
  supplierUser: SupplierPortalUser | null;
  setSupplierUser: (user: SupplierPortalUser | null) => void;
  isBootstrapping: boolean;
  setIsBootstrapping: (loading: boolean) => void;
}

export const useSupplierPortalStore = create<SupplierPortalState>((set) => ({
  supplierUser: null,
  setSupplierUser: (user) => set({ supplierUser: user }),
  isBootstrapping: true,
  setIsBootstrapping: (loading) => set({ isBootstrapping: loading }),
}));
