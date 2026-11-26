import { apiClient, unwrap } from '@/shared/lib/apiClient';

export interface OnboardingProgressDoc {
  _id: string;
  template: 'retail' | 'wholesale' | 'chain' | 'hospital';
  currentStepIndex: number;
  completedSteps: string[];
  skippedSteps: string[];
  stepData: Record<string, unknown>;
  isCompleted: boolean;
  isDemoMode: boolean;
  lastDemoResetAt?: string;
}

export interface OnboardingResponse {
  progress: OnboardingProgressDoc;
  steps: string[];
  templates: Record<
    string,
    { label: string; description: string; recommendedModules: string[]; defaultTaxRate: number }
  >;
}

export const getOnboarding = () => unwrap<OnboardingResponse>(apiClient.get('/onboarding'));

export const saveStep = (payload: {
  step: string;
  action: 'complete' | 'skip';
  template?: 'retail' | 'wholesale' | 'chain' | 'hospital';
  data?: Record<string, unknown>;
}) => unwrap<OnboardingProgressDoc>(apiClient.post('/onboarding/step', payload));

export const controlDemo = (payload: { enable?: boolean; resetData?: boolean }) =>
  unwrap<OnboardingProgressDoc>(apiClient.post('/onboarding/demo', payload));
