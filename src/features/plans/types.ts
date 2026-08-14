export type SupportLevel = 'basic' | 'priority' | 'dedicated';

export interface PlanLimit {
  key: string;
  label: string;
  value: number; // -1 = unlimited
}

export interface PlanModule {
  key: string;
  label: string;
  enabled: boolean;
}

export interface PlanFeatures {
  supportLevel: SupportLevel;
  limits: PlanLimit[];
  modules: PlanModule[];
}

// Standard billing terms an owner can pick at checkout instead of the plan's
// base price/durationDays, each priced independently by the admin.
export const STANDARD_DURATION_MONTHS = [3, 6, 12, 36, 60] as const;
export type StandardDurationMonths = (typeof STANDARD_DURATION_MONTHS)[number];

export interface PlanDurationOption {
  months: StandardDurationMonths;
  price: number;
}

export interface Plan {
  _id: string;
  name: string;
  crmType: string;
  price: number;
  currency: string;
  durationDays: number;
  durationOptions?: PlanDurationOption[];
  features: PlanFeatures;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export type SubscriptionStatus = 'active' | 'trial' | 'expired' | 'none';

export interface SubscriptionMeta {
  status: SubscriptionStatus;
  planName?: string;
  endDate?: string;
  daysLeft?: number;
  isTrialUsed?: boolean;
  trialEndDate?: string;
}
