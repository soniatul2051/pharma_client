import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Circle, SkipForward, RotateCcw, FlaskConical, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageHeader } from '@/shared/ui/PageHeader';
import { Badge } from '@/shared/ui/Badge';
import { Button } from '@/shared/ui/Button';
import { FormField, Input } from '@/shared/ui/Field';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { toast } from '@/shared/stores/toastStore';
import * as onboardingApi from '../api/onboarding.api';

const STEP_META: Record<string, { title: string; subtitle: string; link?: string }> = {
  business_profile: { title: 'Business Profile', subtitle: 'Verify pharmacy legal name, contact phone, and address.' },
  template_selection: { title: 'Industry Template', subtitle: 'Choose Retail, Wholesale, Chain, or Hospital defaults.' },
  gst_tax_setup: { title: 'GST & Drug License', subtitle: 'Configure GSTIN, DL numbers, and tax slabs.', link: '/settings' },
  branch_setup: { title: 'Branches & Counters', subtitle: 'Set up your main store and additional branches.', link: '/branches' },
  bank_upi_setup: { title: 'Bank & UPI Details', subtitle: 'Add bank accounts for invoice QR and settlements.', link: '/settings' },
  cash_register_setup: { title: 'Cash Registers', subtitle: 'Register POS tills for shift reconciliation.', link: '/cash-registers' },
  medicine_catalog_import: { title: 'Medicine Catalog', subtitle: 'Adopt medicines from Global Master or import CSV.', link: '/medicines' },
  opening_stock: { title: 'Opening Stock & Batches', subtitle: 'Enter batch numbers, expiry dates, and MRP.', link: '/purchase-orders' },
  suppliers_setup: { title: 'Suppliers / Distributors', subtitle: 'Add your primary wholesale distributors.', link: '/suppliers' },
  team_roles: { title: 'Team & Permissions', subtitle: 'Invite pharmacists, cashiers, and inventory managers.', link: '/users' },
  invoice_template: { title: 'Invoice Template', subtitle: 'Pick thermal 80mm/58mm or A4 invoice format.', link: '/settings' },
  test_invoice: { title: 'Test Invoice & Go Live', subtitle: 'Create a test bill in POS to verify GST & FEFO.', link: '/billing' },
};

export function OnboardingWizard() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ['onboarding'], queryFn: onboardingApi.getOnboarding });
  const [selectedStepIdx, setSelectedStepIdx] = useState<number | null>(null);
  const [businessName, setBusinessName] = useState('');
  const [phone, setPhone] = useState('');
  const [saving, setSaving] = useState(false);

  const progress = data?.progress;
  const steps = data?.steps ?? [];
  const activeIdx = selectedStepIdx ?? progress?.currentStepIndex ?? 0;
  const activeStep = steps[activeIdx] || 'business_profile';
  const meta = STEP_META[activeStep] || { title: activeStep, subtitle: '' };

  const completedSet = new Set(progress?.completedSteps ?? []);
  const skippedSet = new Set(progress?.skippedSteps ?? []);
  const pct = steps.length > 0 ? Math.round(((completedSet.size + skippedSet.size) / steps.length) * 100) : 0;

  const handleStepAction = async (action: 'complete' | 'skip', template?: 'retail' | 'wholesale' | 'chain' | 'hospital') => {
    setSaving(true);
    try {
      const stepData =
        activeStep === 'business_profile' && (businessName || phone)
          ? { name: businessName || undefined, phone: phone || undefined }
          : undefined;
      await onboardingApi.saveStep({ step: activeStep, action, template, data: stepData });
      await qc.invalidateQueries({ queryKey: ['onboarding'] });
      toast.success(action === 'complete' ? 'Step completed!' : 'Step skipped');
      if (activeIdx + 1 < steps.length) setSelectedStepIdx(activeIdx + 1);
    } catch (e) {
      toast.error(apiErrorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const handleDemoReset = async () => {
    setSaving(true);
    try {
      await onboardingApi.controlDemo({ enable: true, resetData: true });
      await qc.invalidateQueries({ queryKey: ['onboarding'] });
      toast.success('Interactive Demo Sandbox seeded & reset.');
    } catch (e) {
      toast.error(apiErrorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Onboarding & Setup Wizard"
        subtitle="12-step resumable pharmacy setup with industry templates and isolated demo sandbox"
        actions={
          <div className="flex items-center gap-2">
            {progress?.isDemoMode && <Badge tone="amber">Demo Sandbox Active</Badge>}
            <Button variant="secondary" onClick={handleDemoReset} disabled={saving}>
              <FlaskConical className="h-4 w-4 mr-1.5" />
              {progress?.isDemoMode ? 'Reset Demo Data' : 'Launch Demo Sandbox'}
            </Button>
          </div>
        }
      />

      <div className="rounded-xl border border-slate-200 bg-white p-4 flex items-center justify-between gap-4">
        <div>
          <div className="text-sm font-semibold text-slate-900">Setup Progress: {pct}%</div>
          <div className="text-xs text-slate-500">
            {completedSet.size} completed · {skippedSet.size} skipped · {steps.length} total steps
          </div>
        </div>
        <div className="w-48 h-2.5 rounded-full bg-slate-100 overflow-hidden">
          <div className="h-full bg-indigo-600 transition-all" style={{ width: `${pct}%` }} />
        </div>
      </div>

      {isLoading ? (
        <div className="text-sm text-slate-500">Loading onboarding progress…</div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-1">
            {steps.map((step, idx) => {
              const done = completedSet.has(step);
              const skipped = skippedSet.has(step);
              const isActive = idx === activeIdx;
              return (
                <button
                  key={step}
                  onClick={() => setSelectedStepIdx(idx)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-left text-xs font-medium transition-colors ${
                    isActive ? 'bg-indigo-50 text-indigo-700' : 'hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    {done ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    ) : skipped ? (
                      <SkipForward className="h-4 w-4 text-amber-500" />
                    ) : (
                      <Circle className="h-4 w-4 text-slate-300" />
                    )}
                    <span>{idx + 1}. {STEP_META[step]?.title ?? step}</span>
                  </span>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-2 rounded-xl border border-slate-200 bg-white p-6 space-y-5">
            <div>
              <Badge tone="indigo">Step {activeIdx + 1} of {steps.length}</Badge>
              <h2 className="text-lg font-bold text-slate-900 mt-2">{meta.title}</h2>
              <p className="text-sm text-slate-500">{meta.subtitle}</p>
            </div>

            {activeStep === 'business_profile' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField label="Pharmacy Display Name">
                  <Input value={businessName} onChange={(e) => setBusinessName(e.target.value)} placeholder="e.g. HealthPlus Pharmacy" />
                </FormField>
                <FormField label="Contact Phone">
                  <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="10-digit mobile" />
                </FormField>
              </div>
            )}

            {activeStep === 'template_selection' && data?.templates && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {Object.entries(data.templates).map(([key, tpl]) => (
                  <button
                    key={key}
                    onClick={() => handleStepAction('complete', key as 'retail' | 'wholesale' | 'chain' | 'hospital')}
                    className={`p-4 rounded-xl border text-left transition-colors ${
                      progress?.template === key
                        ? 'border-indigo-600 bg-indigo-50/50'
                        : 'border-slate-200 hover:border-indigo-300'
                    }`}
                  >
                    <div className="font-semibold text-sm text-slate-900">{tpl.label}</div>
                    <div className="text-xs text-slate-500 mt-1">{tpl.description}</div>
                  </button>
                ))}
              </div>
            )}

            {meta.link && (
              <div>
                <Link
                  to={meta.link}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
                >
                  Open {meta.title} <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            )}

            <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
              <Button variant="secondary" onClick={() => handleStepAction('skip')} disabled={saving}>
                <RotateCcw className="h-4 w-4 mr-1.5" />
                Skip for Now
              </Button>
              <Button onClick={() => handleStepAction('complete')} disabled={saving}>
                <CheckCircle2 className="h-4 w-4 mr-1.5" />
                {saving ? 'Saving…' : 'Mark Complete & Continue'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
