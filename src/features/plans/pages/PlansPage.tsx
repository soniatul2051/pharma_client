import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Check, X, ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSessionStore } from '@/features/auth/store/sessionStore';
import { Role } from '@/shared/types';
import { fetchPlans, PLANS_QUERY_KEY } from '../api/plans.api';
import PlanCard from '../components/PlanCard';
import MySubscription from '../components/MySubscription';
import type { Plan } from '../types';

export function PlansPage() {
  const currentUser = useSessionStore((s) => s.currentUser);
  const business = useSessionStore((s) => s.business);
  const isOwner = currentUser?.role === Role.OWNER;

  const [showComparison, setShowComparison] = useState(false);

  const { data: plans = [], isLoading } = useQuery<Plan[]>({
    queryKey: PLANS_QUERY_KEY,
    queryFn: fetchPlans,
    enabled: isOwner,
    staleTime: 1000 * 60 * 5,
  });

  const currentPlanId = business?.subscription?.planId;
  const isSubscribed = business?.subscription?.status === 'active';

  const { allLimitKeys, allModuleKeys } = useMemo(() => {
    const seenLimits = new Set<string>();
    const seenModules = new Set<string>();
    const limits: { key: string; label: string }[] = [];
    const modules: { key: string; label: string }[] = [];
    for (const plan of plans) {
      for (const l of plan.features?.limits ?? []) {
        if (!seenLimits.has(l.key)) {
          seenLimits.add(l.key);
          limits.push({ key: l.key, label: l.label });
        }
      }
      for (const m of plan.features?.modules ?? []) {
        if (!seenModules.has(m.key)) {
          seenModules.add(m.key);
          modules.push({ key: m.key, label: m.label });
        }
      }
    }
    return { allLimitKeys: limits, allModuleKeys: modules };
  }, [plans]);

  if (!isOwner) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <p className="text-lg font-semibold text-gray-600 dark:text-gray-300">Only the business owner can manage the subscription plan.</p>
      </div>
    );
  }

  return (
    <div className="relative mx-auto px-4 py-6 select-none min-h-screen overflow-x-clip">
      <div className="pointer-events-none absolute -top-24 left-1/2 -z-10 h-[300px] w-full max-w-[600px] -translate-x-1/2 bg-teal-500/10 blur-[120px] rounded-full dark:bg-teal-500/5" />
      <div className="pointer-events-none absolute -top-40 right-10 -z-10 h-[250px] w-[250px] bg-emerald-500/10 blur-[100px] rounded-full dark:bg-emerald-500/5" />

      <div className="mb-8">
        <MySubscription />
      </div>

      <div className="relative mb-10 text-center">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 dark:bg-teal-950/40 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-teal-600 dark:text-teal-400 mb-4 ring-1 ring-teal-500/10 dark:ring-teal-400/20">
          <span className="flex h-1.5 w-1.5 rounded-full bg-teal-600 dark:bg-teal-400 animate-pulse"></span>
          Plans &amp; Pricing
        </div>
        <h1 className="text-3xl font-black tracking-tight text-gray-900 dark:text-white sm:text-5xl text-balance">
          Choose the{' '}
          <span className="bg-gradient-to-r from-teal-600 via-emerald-600 to-cyan-500 bg-clip-text text-transparent dark:from-teal-400 dark:via-emerald-400 dark:to-cyan-400">
            Perfect Plan
          </span>{' '}
          for Your Pharmacy
        </h1>
        <p className="mx-auto mt-4 text-base text-gray-500 dark:text-gray-400 sm:text-lg text-pretty">
          Scalable subscription plans designed to fit your pharmacy&apos;s size. Unlock premium modules, increase usage limits, and grow your business.
        </p>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="flex h-[450px] flex-col rounded-3xl border border-slate-100 bg-white p-6 dark:border-slate-800 dark:bg-[var(--card)] shadow-sm animate-pulse justify-between"
            >
              <div>
                <div className="flex items-center justify-between">
                  <div className="h-6 w-32 rounded-lg bg-slate-200 dark:bg-slate-800" />
                  <div className="h-5 w-24 rounded-full bg-slate-100 dark:bg-slate-800" />
                </div>
                <div className="mt-4 h-10 w-24 rounded-lg bg-slate-200 dark:bg-slate-800" />
                <div className="mt-6 space-y-3">
                  <div className="h-4 w-full rounded-md bg-slate-100 dark:bg-slate-800" />
                  <div className="h-4 w-5/6 rounded-md bg-slate-100 dark:bg-slate-800" />
                  <div className="h-4 w-4/5 rounded-md bg-slate-100 dark:bg-slate-800" />
                </div>
              </div>
              <div className="h-10 w-full rounded-xl bg-slate-200 dark:bg-slate-800 mt-6" />
            </div>
          ))}
        </div>
      ) : plans.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <p className="text-lg font-semibold text-gray-600 dark:text-gray-300">No plans available at the moment.</p>
          <p className="mt-2 text-sm text-gray-400">Please check back later.</p>
        </div>
      ) : (
        <div
          className={`grid grid-cols-1 gap-6 ${
            plans.length === 2 ? 'max-w-2xl mx-auto md:grid-cols-2' : plans.length >= 3 ? 'md:grid-cols-3' : ''
          }`}
        >
          {plans.map((plan, index) => (
            <PlanCard
              key={plan._id}
              plan={plan}
              isCurrentPlan={isSubscribed && currentPlanId === plan._id}
              isOwner={isOwner}
              accentIndex={index}
            />
          ))}
        </div>
      )}

      {plans.length > 1 && (
        <div className="mt-16">
          <div className="flex justify-center">
            <button
              onClick={() => setShowComparison((v) => !v)}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-3 text-sm font-bold text-slate-700 shadow-sm transition-all hover:bg-slate-50 hover:shadow active:scale-95 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {showComparison ? 'Hide Full Comparison' : 'Compare Plans & Features'}
              <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${showComparison ? 'rotate-180' : ''}`} />
            </button>
          </div>

          <AnimatePresence>
            {showComparison && (
              <motion.div
                key="comparison"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.25 }}
                className="overflow-hidden"
              >
                <div className="mt-8 overflow-x-auto rounded-3xl border border-slate-200 bg-white/50 dark:border-slate-800 dark:bg-slate-900/50 backdrop-blur-md shadow-lg">
                  <table className="w-full table-fixed border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-800/70">
                        <th className="w-56 px-6 py-4 text-left text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          Feature
                        </th>
                        {plans.map((plan) => (
                          <th key={plan._id} className="px-6 py-4 text-center text-xs font-extrabold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                            <span className="block text-sm">{plan.name}</span>
                            <span className="mt-1 block text-xs font-black text-teal-600 dark:text-teal-400 normal-case">
                              ₹{plan.price.toLocaleString('en-IN')}
                            </span>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      <tr className="transition hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                        <td className="px-6 py-4 font-semibold text-slate-700 dark:text-slate-300">Support Level</td>
                        {plans.map((plan) => (
                          <td key={plan._id} className="px-6 py-4 text-center capitalize text-slate-600 dark:text-slate-300 font-medium">
                            {plan.features?.supportLevel ?? '—'}
                          </td>
                        ))}
                      </tr>

                      {allLimitKeys.length > 0 && (
                        <tr className="bg-slate-50/40 dark:bg-slate-800/30">
                          <td colSpan={plans.length + 1} className="px-6 py-2.5 text-xs font-extrabold uppercase tracking-wider text-teal-500 dark:text-teal-400/90">
                            Usage Limits
                          </td>
                        </tr>
                      )}
                      {allLimitKeys.map(({ key, label }) => (
                        <tr key={key} className="transition hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                          <td className="px-6 py-4 text-slate-600 dark:text-slate-400">{label}</td>
                          {plans.map((plan) => {
                            const limit = plan.features?.limits?.find((l) => l.key === key);
                            const val = limit?.value;
                            return (
                              <td key={plan._id} className="px-6 py-4 text-center font-bold">
                                {val === undefined ? (
                                  <span className="text-slate-400 dark:text-slate-600">—</span>
                                ) : val === -1 ? (
                                  <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-2 py-0.5 text-xs font-extrabold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400">
                                    Unlimited
                                  </span>
                                ) : (
                                  <span className="text-slate-900 dark:text-white">{val.toLocaleString('en-IN')}</span>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      ))}

                      {allModuleKeys.length > 0 && (
                        <tr className="bg-slate-50/40 dark:bg-slate-800/30">
                          <td colSpan={plans.length + 1} className="px-6 py-2.5 text-xs font-extrabold uppercase tracking-wider text-teal-500 dark:text-teal-400/90">
                            Features &amp; Modules
                          </td>
                        </tr>
                      )}
                      {allModuleKeys.map(({ key, label }) => (
                        <tr key={key} className="transition hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                          <td className="px-6 py-4 text-slate-600 dark:text-slate-400">{label}</td>
                          {plans.map((plan) => {
                            const mod = plan.features?.modules?.find((m) => m.key === key);
                            return (
                              <td key={plan._id} className="px-6 py-4 text-center">
                                {mod?.enabled ? (
                                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-50 dark:bg-emerald-500/10 mx-auto">
                                    <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                                  </span>
                                ) : (
                                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-slate-50 dark:bg-slate-800/50 mx-auto">
                                    <X className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500" />
                                  </span>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}

export default PlansPage;
