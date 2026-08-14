import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Building2, Clock, Lock, Mail, MapPin, Phone, Tag, User as UserIcon, X, AlertCircle } from 'lucide-react';
import { toast } from '@/shared/stores/toastStore';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { useSessionStore } from '@/features/auth/store/sessionStore';
import { getMyBusiness } from '@/features/business/api/business.api';
import { createOrder, fetchPlans, PLANS_QUERY_KEY, validateCoupon, verifyPayment, type CouponPreview } from '../api/plans.api';
import type { Plan, PlanDurationOption } from '../types';

declare global {
  interface Window {
    Razorpay: any;
  }
}

function loadRazorpayScript(src: string): Promise<boolean> {
  return new Promise((resolve) => {
    if (document.querySelector(`script[src="${src}"]`)) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = src;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

interface DurationChoice {
  months: number;
  price: number;
  isBase: boolean;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^[0-9]{7,15}$/;
const COUPON_PATTERN = /^[A-Za-z0-9_-]+$/;
const GSTIN_PATTERN = /^[0-9]{2}[A-Za-z]{5}[0-9]{4}[A-Za-z]{1}[1-9A-Za-z]{1}Z[0-9A-Za-z]{1}$/;
const GST_RATE_PERCENT = 18;
const SESSION_SECONDS = 5 * 60;

function formatTimer(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

function formatDurationLabel(months: number): string {
  return months % 12 === 0 ? `${months / 12} yr` : `${months} mo`;
}

function buildDurationChoices(plan: Plan): DurationChoice[] {
  const baseMonths = Math.max(1, Math.round(plan.durationDays / 30));
  const base: DurationChoice = { months: baseMonths, price: plan.price, isBase: true };
  const extra: DurationChoice[] = (plan.durationOptions ?? [])
    .filter((o) => o.months !== baseMonths)
    .map((o: PlanDurationOption) => ({ months: o.months, price: o.price, isBase: false }));
  return [base, ...extra].sort((a, b) => a.months - b.months);
}

function formatRupees(paise: number): string {
  return (paise / 100).toLocaleString('en-IN');
}

function formatAddress(address?: { addressLine?: string; city?: string; state?: string; country?: string; pinCode?: string }): string | null {
  if (!address) return null;
  const parts = [address.addressLine, address.city, address.state, address.pinCode, address.country].filter(Boolean);
  return parts.length ? parts.join(', ') : null;
}

function InfoRow({ icon, label, value }: { icon: React.ReactNode; label: string; value?: string | null }) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-gray-500 dark:bg-white/10 dark:text-gray-400">
        {icon}
      </span>
      <div className="min-w-0">
        <p className="text-xs font-medium uppercase tracking-wide text-gray-400 dark:text-gray-500">{label}</p>
        <p className={`truncate text-sm font-medium ${value ? 'text-gray-900 dark:text-white' : 'text-gray-400 dark:text-gray-500 italic'}`}>
          {value || 'Not provided'}
        </p>
      </div>
    </div>
  );
}

export default function Checkout() {
  const { id: planId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const currentUser = useSessionStore((s) => s.currentUser);
  const business = useSessionStore((s) => s.business);
  const setBusiness = useSessionStore((s) => s.setBusiness);

  // Same query key as PlansPage — reuses its cached list instead of
  // refetching when the user arrives here via the "Get <plan>" link.
  const { data: plans = [], isLoading } = useQuery<Plan[]>({
    queryKey: PLANS_QUERY_KEY,
    queryFn: fetchPlans,
    staleTime: 1000 * 60 * 5,
  });
  const plan = useMemo(() => plans.find((p) => p._id === planId), [plans, planId]);

  const [isPaying, setIsPaying] = useState(false);
  const [scriptReady, setScriptReady] = useState(false);
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<CouponPreview | null>(null);
  const [isApplyingCoupon, setIsApplyingCoupon] = useState(false);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(SESSION_SECONDS);
  const [selectedMonths, setSelectedMonths] = useState<number | null>(null);
  const [gstNumberInput, setGstNumberInput] = useState('');
  const [gstNumberError, setGstNumberError] = useState<string | null>(null);

  useEffect(() => {
    loadRazorpayScript('https://checkout.razorpay.com/v1/checkout.js').then(setScriptReady);
  }, []);

  useEffect(() => {
    setSecondsLeft(SESSION_SECONDS);
    const intervalId = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(intervalId);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(intervalId);
  }, [planId]);

  const sessionExpired = secondsLeft <= 0;

  const durationChoices = useMemo(() => (plan ? buildDurationChoices(plan) : []), [plan]);
  const selectedDuration = durationChoices.find((d) => d.months === selectedMonths) ?? durationChoices[0] ?? null;

  const profileIssues = useMemo(() => {
    const issues: string[] = [];
    if (!currentUser?.name?.trim()) issues.push('Your name is missing');
    if (!currentUser?.email?.trim() || !EMAIL_PATTERN.test(currentUser.email.trim())) issues.push('A valid email is required');
    if (!currentUser?.phone?.trim() || !PHONE_PATTERN.test(currentUser.phone.trim())) issues.push('A valid phone number is required');
    return issues;
  }, [currentUser]);

  const businessAddress = formatAddress(business?.address);

  const preGstAmount = selectedDuration ? Math.round(selectedDuration.price * 100) : 0;
  const taxableAmount = appliedCoupon ? appliedCoupon.finalAmount : preGstAmount;
  const gstAmount = Math.round((taxableAmount * GST_RATE_PERCENT) / 100);
  const totalPayable = taxableAmount + gstAmount;

  useEffect(() => {
    setSelectedMonths(null);
    setAppliedCoupon(null);
    setCouponError(null);
    setCouponInput('');
  }, [planId]);

  const handleSelectDuration = (months: number) => {
    setSelectedMonths(months);
    setAppliedCoupon(null);
    setCouponError(null);
  };

  const handleApplyCoupon = async () => {
    if (!plan || !selectedDuration) return;
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    if (code.length < 3 || !COUPON_PATTERN.test(code)) {
      setCouponError('Coupon codes are at least 3 characters — letters, numbers, - and _ only.');
      return;
    }

    setIsApplyingCoupon(true);
    setCouponError(null);
    try {
      const preview = await validateCoupon({
        code,
        planId: plan._id,
        ...(selectedDuration.isBase ? {} : { durationMonths: selectedDuration.months }),
      });
      setAppliedCoupon(preview);
      toast.success(`Coupon "${preview.code}" applied!`);
    } catch (err) {
      setAppliedCoupon(null);
      setCouponError(apiErrorMessage(err, 'Invalid or expired coupon code.'));
    } finally {
      setIsApplyingCoupon(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponError(null);
    setCouponInput('');
  };

  const handlePay = async () => {
    if (!plan || !selectedDuration) return;
    if (sessionExpired) {
      toast.error('This session has expired. Please refresh to get the latest price.');
      return;
    }
    if (profileIssues.length > 0) {
      toast.error('Please complete your profile before subscribing.');
      return;
    }
    const gstNumber = gstNumberInput.trim().toUpperCase();
    if (gstNumber && !GSTIN_PATTERN.test(gstNumber)) {
      setGstNumberError('Enter a valid 15-character GSTIN, or leave this field blank.');
      toast.error('Please enter a valid GST number or clear the field.');
      return;
    }
    if (!scriptReady || !window.Razorpay) {
      toast.error('Payment gateway is still loading. Please try again in a moment.');
      return;
    }

    setIsPaying(true);
    try {
      const order = await createOrder({
        planId: plan._id,
        ...(appliedCoupon ? { couponCode: appliedCoupon.code } : {}),
        ...(selectedDuration.isBase ? {} : { durationMonths: selectedDuration.months }),
        ...(gstNumber ? { gstNumber } : {}),
      });

      const razorpay = new window.Razorpay({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: 'PharmaCore',
        description: `${order.planName} plan subscription`,
        order_id: order.razorpayOrderId,
        prefill: {
          name: currentUser?.name,
          email: currentUser?.email,
          contact: currentUser?.phone,
        },
        theme: { color: '#0d9488' },
        handler: async (response: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
          try {
            await verifyPayment(response);
            toast.success('Payment successful — subscription activated!');
            try {
              const refreshed = await getMyBusiness();
              setBusiness(refreshed);
            } catch {
              // Non-fatal — the subscription is active regardless of whether this refetch succeeds.
            }
            navigate('/plans', { replace: true });
          } catch (err) {
            toast.error(apiErrorMessage(err, 'Payment verification failed. Contact support if the amount was deducted.'));
          } finally {
            setIsPaying(false);
          }
        },
        modal: {
          ondismiss: () => setIsPaying(false),
        },
      });

      razorpay.open();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not start checkout. Please try again.'));
      setIsPaying(false);
    }
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl py-20">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_380px]">
          <div className="h-72 animate-pulse rounded-2xl bg-gray-100 dark:bg-[var(--card)]" />
          <div className="h-72 animate-pulse rounded-2xl bg-gray-100 dark:bg-[var(--card)]" />
        </div>
      </div>
    );
  }

  if (!plan || !selectedDuration) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <p className="text-lg font-semibold text-gray-600 dark:text-gray-300">Plan not found.</p>
        <Link to="/plans" className="mt-3 text-sm font-semibold text-teal-600 hover:underline dark:text-teal-400">
          ← Back to plans
        </Link>
      </div>
    );
  }

  const payDisabled = isPaying || !scriptReady || profileIssues.length > 0 || sessionExpired;

  return (
    <div className="mx-auto px-2 pb-10">
      <div className="sticky top-0 z-20 -mx-2 mb-6 flex items-center justify-between border-b border-gray-200 bg-white/95 px-4 py-3 backdrop-blur dark:border-[var(--border)] dark:bg-[var(--card)]">
        <Link
          to="/plans"
          className="inline-flex items-center gap-1 text-sm font-medium text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
        >
          <ArrowLeft className="h-4 w-4" /> Back to plans
        </Link>

        <div
          className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold ${
            sessionExpired
              ? 'bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400'
              : secondsLeft <= 60
              ? 'bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400'
              : 'bg-gray-100 text-gray-500 dark:bg-white/10 dark:text-gray-400'
          }`}
        >
          <Clock className="h-4 w-4" />
          {sessionExpired ? 'Session expired' : formatTimer(secondsLeft)}
        </div>
      </div>

      <div className="px-2">
        <h1 className="mb-6 text-xl font-bold text-gray-900 dark:text-white">Confirm your subscription</h1>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_480px] lg:items-start">
          <div className="space-y-6">
            {profileIssues.length > 0 && (
              <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-500/20 dark:bg-amber-500/10">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
                <div className="text-sm">
                  <p className="font-semibold text-amber-800 dark:text-amber-300">Complete your profile to continue</p>
                  <ul className="mt-1 list-inside list-disc text-amber-700 dark:text-amber-400">
                    {profileIssues.map((issue) => (
                      <li key={issue}>{issue}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-md dark:border-[var(--border)] dark:bg-[var(--card)]">
              <div className="mb-4 flex items-center gap-2">
                <UserIcon className="h-5 w-5 text-gray-400" />
                <h2 className="text-sm font-bold uppercase tracking-wide text-gray-500 dark:text-gray-400">Your Details</h2>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <InfoRow icon={<UserIcon className="h-4 w-4" />} label="Name" value={currentUser?.name} />
                <InfoRow icon={<Mail className="h-4 w-4" />} label="Email" value={currentUser?.email} />
                <InfoRow icon={<Phone className="h-4 w-4" />} label="Phone" value={currentUser?.phone} />
              </div>
            </div>

            {business ? (
              <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-md dark:border-[var(--border)] dark:bg-[var(--card)]">
                <div className="mb-4 flex items-center gap-2">
                  <Building2 className="h-5 w-5 text-gray-400" />
                  <h2 className="text-sm font-bold uppercase tracking-wide text-gray-500 dark:text-gray-400">Business Details</h2>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <InfoRow icon={<Building2 className="h-4 w-4" />} label="Business Name" value={business.businessName} />
                  <InfoRow icon={<Mail className="h-4 w-4" />} label="Business Email" value={business.email} />
                  <InfoRow icon={<Phone className="h-4 w-4" />} label="Business Phone" value={business.phone} />
                  <InfoRow icon={<MapPin className="h-4 w-4" />} label="Address" value={businessAddress} />
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-gray-300 bg-gray-50 p-6 text-center text-sm text-gray-500 dark:border-[var(--border)] dark:bg-[var(--muted)] dark:text-gray-400">
                No business profile set up yet.
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-md dark:border-[var(--border)] dark:bg-[var(--card)] lg:sticky lg:top-6">
            <p className="mb-4 text-sm text-gray-500 dark:text-gray-400">
              You&apos;re subscribing to the <span className="font-semibold text-gray-900 dark:text-white">{plan.name}</span> plan.
            </p>

            {durationChoices.length > 1 && (
              <div className="mb-4">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">Billing Duration</p>
                <div className="flex flex-wrap gap-2">
                  {durationChoices.map((choice) => {
                    const active = choice.months === selectedDuration.months;
                    return (
                      <button
                        key={choice.months}
                        onClick={() => handleSelectDuration(choice.months)}
                        className={`rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${
                          active
                            ? 'border-teal-500 bg-teal-50 text-teal-700 dark:border-teal-400 dark:bg-teal-500/10 dark:text-teal-300'
                            : 'border-gray-200 text-gray-600 hover:border-gray-300 dark:border-[var(--border)] dark:text-gray-300 dark:hover:border-gray-500'
                        }`}
                      >
                        <div>{formatDurationLabel(choice.months)}</div>
                        <div className="mt-0.5 font-normal text-gray-400 dark:text-gray-500">₹{choice.price.toLocaleString('en-IN')}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex items-center justify-between rounded-xl border border-gray-100 bg-gray-50 p-4 dark:border-[var(--border)] dark:bg-[var(--muted)]">
              <div>
                <p className="font-semibold text-gray-900 dark:text-white">{plan.name}</p>
                <p className="text-sm text-gray-500 dark:text-gray-400">Billed every {formatDurationLabel(selectedDuration.months)}</p>
              </div>
              {appliedCoupon ? (
                <div className="text-right">
                  <p className="text-sm text-gray-400 line-through dark:text-gray-500">₹{selectedDuration.price.toLocaleString('en-IN')}</p>
                  <p className="text-2xl font-extrabold text-gray-900 dark:text-white">₹{formatRupees(totalPayable)}</p>
                </div>
              ) : (
                <p className="text-2xl font-extrabold text-gray-900 dark:text-white">₹{formatRupees(totalPayable)}</p>
              )}
            </div>

            <div className="mt-4">
              {appliedCoupon ? (
                <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 dark:border-emerald-500/20 dark:bg-emerald-500/10">
                  <div className="flex items-center gap-2">
                    <Tag className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                    <span className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">{appliedCoupon.code}</span>
                    <span className="text-xs text-emerald-600 dark:text-emerald-400">
                      · {appliedCoupon.discountType === 'percentage' ? `${appliedCoupon.discountValue}% off` : `₹${appliedCoupon.discountValue} off`}
                    </span>
                  </div>
                  <button
                    onClick={handleRemoveCoupon}
                    className="text-emerald-600 hover:text-emerald-800 dark:text-emerald-400 dark:hover:text-emerald-200"
                    aria-label="Remove coupon"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              ) : (
                <div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => {
                        setCouponInput(e.target.value.toUpperCase());
                        if (couponError) setCouponError(null);
                      }}
                      onKeyDown={(e) => e.key === 'Enter' && handleApplyCoupon()}
                      placeholder="Have a coupon code?"
                      className="flex-1 rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 outline-none focus:border-teal-400 dark:border-[var(--border)] dark:bg-[var(--muted)] dark:text-white"
                    />
                    <button
                      onClick={handleApplyCoupon}
                      disabled={isApplyingCoupon || !couponInput.trim()}
                      className="shrink-0 rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-[var(--border)] dark:text-gray-300 dark:hover:bg-[var(--muted)]"
                    >
                      {isApplyingCoupon ? 'Checking...' : 'Apply'}
                    </button>
                  </div>
                  {couponError && <p className="mt-1.5 text-xs text-rose-500 dark:text-rose-400">{couponError}</p>}
                </div>
              )}
            </div>

            <div className="mt-4">
              <label htmlFor="gstNumber" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">
                GST Number (optional)
              </label>
              <input
                id="gstNumber"
                type="text"
                value={gstNumberInput}
                onChange={(e) => {
                  setGstNumberInput(e.target.value.toUpperCase());
                  if (gstNumberError) setGstNumberError(null);
                }}
                placeholder="e.g. 22AAAAA0000A1Z5"
                maxLength={15}
                className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-gray-900 outline-none dark:bg-[var(--muted)] dark:text-white ${
                  gstNumberError ? 'border-rose-400 focus:border-rose-500' : 'border-gray-200 focus:border-teal-400 dark:border-[var(--border)]'
                }`}
              />
              {gstNumberError ? (
                <p className="mt-1.5 text-xs text-rose-500 dark:text-rose-400">{gstNumberError}</p>
              ) : (
                <p className="mt-1.5 text-xs text-gray-400 dark:text-gray-500">Add your GSTIN to have it included on your invoice.</p>
              )}
            </div>

            <div className="mt-4 space-y-1.5 border-t border-gray-100 pt-4 text-sm dark:border-[var(--border)]">
              <div className="flex justify-between text-gray-500 dark:text-gray-400">
                <span>Plan price</span>
                <span>₹{formatRupees(preGstAmount)}</span>
              </div>
              {appliedCoupon && (
                <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                  <span>Discount</span>
                  <span>-₹{formatRupees(appliedCoupon.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-gray-500 dark:text-gray-400">
                <span>GST ({GST_RATE_PERCENT}%)</span>
                <span>₹{formatRupees(gstAmount)}</span>
              </div>
              <div className="flex justify-between border-t border-gray-100 pt-1.5 font-semibold text-gray-900 dark:border-[var(--border)] dark:text-white">
                <span>Total (incl. GST)</span>
                <span>₹{formatRupees(totalPayable)}</span>
              </div>
            </div>

            <button
              onClick={handlePay}
              disabled={payDisabled}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-teal-600 to-emerald-500 py-3 text-sm font-semibold text-white shadow-md transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Lock className="h-4 w-4" />
              {isPaying ? 'Processing...' : `Pay ₹${formatRupees(totalPayable)} securely`}
            </button>

            {profileIssues.length > 0 && (
              <p className="mt-2 text-center text-xs text-amber-600 dark:text-amber-400">Complete your profile above to enable payment.</p>
            )}

            <p className="mt-3 text-center text-xs text-gray-400 dark:text-gray-500">Payments are processed securely by Razorpay.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
