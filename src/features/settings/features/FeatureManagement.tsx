import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Crown,
  History,
  Layers,
  Lock,
  RotateCcw,
  Save,
  Search,
  ShieldCheck,
  Sliders,
  Sparkles,
  X,
} from 'lucide-react';
import {
  FEATURE_CATEGORIES,
  FEATURE_MAP,
  FEATURE_REGISTRY,
  MANDATORY_FEATURE_KEYS,
  getEnabledDependents,
  getMissingDependencies,
  type FeatureCategory,
  type FeatureDefinition,
  type FeatureKey,
  type PresetKey,
  type WorkspacePreset,
} from '@/shared/features/featureRegistry';
import {
  applyFeaturePreset,
  getFeatureSettings,
  patchFeatureSettings,
  resetFeatureSettings,
} from '../api/features.api';
import { useSessionStore } from '@/features/auth/store/sessionStore';
import { getMyBusiness } from '@/features/business/api/business.api';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { toast } from '@/shared/stores/toastStore';
import { Role } from '@/shared/types';
import { PageHeader } from '@/shared/ui/PageHeader';
import { Button } from '@/shared/ui/Button';
import { Badge } from '@/shared/ui/Badge';

interface PendingDependencyAction {
  type: 'enable' | 'disable';
  target: FeatureKey;
  related: FeatureKey[];
}

export const FeatureManagement: React.FC = () => {
  const queryClient = useQueryClient();
  const currentUser = useSessionStore((s) => s.currentUser);
  const setFeatureConfig = useSessionStore((s) => s.setFeatureConfig);
  const setBusiness = useSessionStore((s) => s.setBusiness);

  const isAdmin =
    currentUser?.role === Role.OWNER ||
    currentUser?.role === Role.SUPER_ADMIN ||
    currentUser?.role === Role.ADMIN;

  const { data, isLoading, error } = useQuery({
    queryKey: ['feature-settings'],
    queryFn: getFeatureSettings,
  });

  const registry = data?.registry ?? FEATURE_REGISTRY;
  const presets = useMemo(() => data?.presets ?? [], [data?.presets]);
  const lockedSet = useMemo(() => new Set<FeatureKey>(data?.lockedFeatures ?? []), [data?.lockedFeatures]);

  const [draftEnabled, setDraftEnabled] = useState<Set<FeatureKey>>(new Set());
  const [search, setSearch] = useState('');
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(FEATURE_CATEGORIES.map((c) => [c, true])),
  );
  const [saving, setSaving] = useState(false);
  const [pendingDep, setPendingDep] = useState<PendingDependencyAction | null>(null);
  const [previewPreset, setPreviewPreset] = useState<WorkspacePreset | null>(null);
  const [showHistory, setShowHistory] = useState(false);

  useEffect(() => {
    if (data) {
      setDraftEnabled(new Set<FeatureKey>(data.enabledFeatures));
      setFeatureConfig(data);
    }
  }, [data, setFeatureConfig]);

  const serverEnabledSet = useMemo(
    () => new Set<FeatureKey>(data?.enabledFeatures ?? []),
    [data?.enabledFeatures],
  );

  const hasUnsavedChanges = useMemo(() => {
    if (!data) return false;
    if (draftEnabled.size !== serverEnabledSet.size) return true;
    for (const k of draftEnabled) {
      if (!serverEnabledSet.has(k)) return true;
    }
    return false;
  }, [data, draftEnabled, serverEnabledSet]);

  const filteredRegistry = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return registry;
    return registry.filter(
      (f) =>
        f.name.toLowerCase().includes(q) ||
        f.description.toLowerCase().includes(q) ||
        f.category.toLowerCase().includes(q) ||
        f.key.toLowerCase().includes(q),
    );
  }, [registry, search]);

  const grouped = useMemo(() => {
    const map = new Map<FeatureCategory, FeatureDefinition[]>();
    for (const cat of FEATURE_CATEGORIES) map.set(cat, []);
    for (const feat of filteredRegistry) {
      const list = map.get(feat.category);
      if (list) list.push(feat);
    }
    return FEATURE_CATEGORIES.map((cat) => ({
      category: cat,
      items: map.get(cat) ?? [],
    })).filter((g) => g.items.length > 0);
  }, [filteredRegistry]);

  const counts = useMemo(() => {
    const total = registry.length;
    const enabled = draftEnabled.size;
    const locked = lockedSet.size;
    const disabled = total - enabled;
    return { total, enabled, disabled, locked };
  }, [registry.length, draftEnabled.size, lockedSet.size]);

  const syncAfterSave = async (updated: Awaited<ReturnType<typeof patchFeatureSettings>>) => {
    setFeatureConfig(updated);
    queryClient.setQueryData(['feature-settings'], updated);
    queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    const business = await getMyBusiness().catch(() => null);
    if (business) setBusiness(business);
  };

  const handleToggle = (feat: FeatureDefinition) => {
    if (!isAdmin || feat.mandatory || lockedSet.has(feat.key)) return;
    const currentlyOn = draftEnabled.has(feat.key);

    if (!currentlyOn) {
      const missing = getMissingDependencies(feat.key, draftEnabled).filter(
        (k) => !lockedSet.has(k),
      );
      const lockedDep = getMissingDependencies(feat.key, draftEnabled).find((k) =>
        lockedSet.has(k),
      );
      if (lockedDep) {
        const lockedName = FEATURE_MAP.get(lockedDep)?.name ?? lockedDep;
        toast.error(`Cannot enable ${feat.name}: dependency "${lockedName}" requires a plan upgrade.`);
        return;
      }
      if (missing.length > 0) {
        setPendingDep({ type: 'enable', target: feat.key, related: missing });
        return;
      }
      const next = new Set(draftEnabled);
      next.add(feat.key);
      setDraftEnabled(next);
    } else {
      const dependents = getEnabledDependents(feat.key, draftEnabled);
      if (dependents.length > 0) {
        setPendingDep({ type: 'disable', target: feat.key, related: dependents });
        return;
      }
      const next = new Set(draftEnabled);
      next.delete(feat.key);
      setDraftEnabled(next);
    }
  };

  const confirmDependencyAction = () => {
    if (!pendingDep) return;
    const next = new Set(draftEnabled);
    if (pendingDep.type === 'enable') {
      next.add(pendingDep.target);
      for (const dep of pendingDep.related) next.add(dep);
    } else {
      next.delete(pendingDep.target);
      for (const dep of pendingDep.related) {
        if (!FEATURE_MAP.get(dep)?.mandatory) next.delete(dep);
      }
    }
    setDraftEnabled(next);
    setPendingDep(null);
  };

  const handleEnableAllEligible = () => {
    const next = new Set<FeatureKey>();
    for (const f of registry) {
      if (f.mandatory || !lockedSet.has(f.key)) {
        next.add(f.key);
      }
    }
    setDraftEnabled(next);
  };

  const handleDisableAllOptional = () => {
    setDraftEnabled(new Set<FeatureKey>(MANDATORY_FEATURE_KEYS));
  };

  const handleSave = async () => {
    if (!data || !isAdmin) return;
    setSaving(true);
    try {
      const enabledFeatures = Array.from(draftEnabled);
      const disabledFeatures = registry
        .filter((f) => !draftEnabled.has(f.key) && !f.mandatory)
        .map((f) => f.key);
      const updated = await patchFeatureSettings({
        enabledFeatures,
        disabledFeatures,
        expectedVersion: data.version,
        autoResolveDependencies: true,
      });
      await syncAfterSave(updated);
      toast.success('Feature settings saved and applied across your workspace.');
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not save feature settings.'));
    } finally {
      setSaving(false);
    }
  };

  const handleApplyPreset = async (presetKey: PresetKey) => {
    if (!data || !isAdmin) return;
    setSaving(true);
    try {
      const updated = await applyFeaturePreset({
        preset: presetKey,
        expectedVersion: data.version,
      });
      await syncAfterSave(updated);
      setPreviewPreset(null);
      toast.success('Workspace preset applied.');
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not apply preset.'));
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    if (!data || !isAdmin) return;
    setSaving(true);
    try {
      const updated = await resetFeatureSettings({ expectedVersion: data.version });
      await syncAfterSave(updated);
      toast.success('Feature settings reset to default.');
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not reset feature settings.'));
    } finally {
      setSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="py-16 text-center text-sm" style={{ color: 'var(--muted-text)' }}>
        Loading feature configuration…
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
        {apiErrorMessage(error, 'Failed to load feature settings.')}
      </div>
    );
  }

  return (
    <div className="space-y-5 pb-10">
      <PageHeader
        title="Feature Management"
        subtitle="Customize active modules, workspace presets, and capabilities for your pharmacy"
        actions={
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <Button
              variant="secondary"
              size="sm"
              icon={History}
              onClick={() => setShowHistory((s) => !s)}
            >
              Audit History
            </Button>
            {isAdmin && (
              <>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={RotateCcw}
                  onClick={handleReset}
                  disabled={saving}
                >
                  Reset Default
                </Button>
                <Button
                  size="sm"
                  icon={Save}
                  onClick={handleSave}
                  loading={saving}
                  disabled={!hasUnsavedChanges}
                >
                  Save Changes
                </Button>
              </>
            )}
          </div>
        }
      />

      {!isAdmin && (
        <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
          <Lock className="h-4 w-4 shrink-0" />
          You have read-only access. Only business administrators can modify feature settings.
        </div>
      )}

      {hasUnsavedChanges && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          <div className="flex items-center gap-2 font-semibold">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
            You have unsaved feature changes. Save to apply them across all connected sessions.
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => data && setDraftEnabled(new Set(data.enabledFeatures))}
            >
              Discard
            </Button>
            <Button size="sm" icon={Save} onClick={handleSave} loading={saving}>
              Save Changes
            </Button>
          </div>
        </div>
      )}

      {/* Summary & Bulk Actions */}
      <div
        className="rounded-2xl border p-4 space-y-4"
        style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="indigo">
              <Sliders className="h-3 w-3 mr-1 inline" />
              {counts.enabled} Enabled
            </Badge>
            <Badge tone="slate">{counts.disabled} Disabled</Badge>
            {counts.locked > 0 && (
              <Badge tone="amber">
                <Crown className="h-3 w-3 mr-1 inline" />
                {counts.locked} Plan Locked
              </Badge>
            )}
            <span className="text-xs font-mono" style={{ color: 'var(--faint)' }}>
              v{data?.version ?? 0} · Plan: {data?.planState ?? 'trial'}
            </span>
          </div>

          {isAdmin && (
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="secondary" size="sm" onClick={handleEnableAllEligible}>
                Enable All Eligible
              </Button>
              <Button variant="secondary" size="sm" onClick={handleDisableAllOptional}>
                Disable All Optional
              </Button>
            </div>
          )}
        </div>

        {/* Search */}
        <div
          className="flex items-center gap-2 rounded-xl border px-3 py-2"
          style={{ background: 'var(--subtle)', borderColor: 'var(--border-soft)' }}
        >
          <Search className="h-4 w-4 shrink-0" style={{ color: 'var(--faint)' }} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search features by name, description, or category…"
            className="w-full bg-transparent text-sm outline-none"
            style={{ color: 'var(--body)' }}
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="p-0.5 rounded hover:opacity-75"
              aria-label="Clear search"
            >
              <X className="h-3.5 w-3.5" style={{ color: 'var(--faint)' }} />
            </button>
          )}
        </div>
      </div>

      {/* Workspace Presets */}
      {isAdmin && presets.length > 0 && (
        <div
          className="rounded-2xl border p-4 space-y-3"
          style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-indigo-600" />
              <h2 className="text-sm font-bold" style={{ color: 'var(--body)' }}>
                Workspace Presets
              </h2>
            </div>
            <span className="text-xs" style={{ color: 'var(--muted-text)' }}>
              Active preset: <strong className="capitalize">{String(data?.preset ?? 'custom').replace(/_/g, ' ')}</strong>
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            {presets.map((preset) => {
              const active = data?.preset === preset.key && !hasUnsavedChanges;
              return (
                <button
                  key={preset.key}
                  type="button"
                  onClick={() => setPreviewPreset(preset)}
                  className={`text-left rounded-xl border p-3 transition-colors ${
                    active ? 'border-indigo-500 bg-indigo-50/50' : 'hover:bg-[var(--subtle)]'
                  }`}
                  style={{ borderColor: active ? undefined : 'var(--border-soft)' }}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-bold" style={{ color: 'var(--body)' }}>
                      {preset.name}
                    </span>
                    {active && <CheckCircle2 className="h-3.5 w-3.5 text-indigo-600 shrink-0" />}
                  </div>
                  <p className="text-[11px] mt-1 line-clamp-2" style={{ color: 'var(--muted-text)' }}>
                    {preset.description}
                  </p>
                  <p className="text-[10px] font-mono mt-2 text-indigo-600">
                    {preset.features.length} modules
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Audit History */}
      {showHistory && (
        <div
          className="rounded-2xl border p-4 space-y-3"
          style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold" style={{ color: 'var(--body)' }}>
              Configuration Audit History
            </h2>
            <button
              type="button"
              onClick={() => setShowHistory(false)}
              className="text-xs"
              style={{ color: 'var(--muted-text)' }}
            >
              Close
            </button>
          </div>
          {!data?.auditHistory?.length ? (
            <p className="text-xs" style={{ color: 'var(--muted-text)' }}>
              No configuration changes recorded yet.
            </p>
          ) : (
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {data.auditHistory.map((entry) => (
                <div
                  key={`${entry.version}-${entry.changedAt}`}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs"
                  style={{ borderColor: 'var(--border-soft)', background: 'var(--subtle)' }}
                >
                  <div>
                    <span className="font-bold" style={{ color: 'var(--body)' }}>
                      v{entry.version} · {entry.action.replace(/_/g, ' ')}
                    </span>
                    {entry.preset && (
                      <span className="ml-1.5 text-[11px]" style={{ color: 'var(--muted-text)' }}>
                        ({entry.preset.replace(/_/g, ' ')})
                      </span>
                    )}
                    <span className="block text-[11px]" style={{ color: 'var(--muted-text)' }}>
                      By {entry.changedByName || 'Administrator'} · {entry.enabledFeatures.length} enabled, {entry.disabledFeatures.length} disabled
                    </span>
                  </div>
                  <span className="font-mono text-[10px]" style={{ color: 'var(--faint)' }}>
                    {new Date(entry.changedAt).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Category Groups */}
      <div className="space-y-3">
        {grouped.map(({ category, items }) => {
          const isExpanded = expandedCategories[category] ?? true;
          const catEnabledCount = items.filter((i) => draftEnabled.has(i.key)).length;
          return (
            <div
              key={category}
              className="rounded-2xl border overflow-hidden"
              style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
            >
              <button
                type="button"
                onClick={() =>
                  setExpandedCategories((prev) => ({ ...prev, [category]: !isExpanded }))
                }
                className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-[var(--subtle)]"
              >
                <div className="flex items-center gap-2">
                  {isExpanded ? (
                    <ChevronDown className="h-4 w-4" style={{ color: 'var(--muted-text)' }} />
                  ) : (
                    <ChevronRight className="h-4 w-4" style={{ color: 'var(--muted-text)' }} />
                  )}
                  <Layers className="h-4 w-4 text-indigo-600" />
                  <span className="text-sm font-bold" style={{ color: 'var(--body)' }}>
                    {category}
                  </span>
                </div>
                <span className="text-xs font-mono" style={{ color: 'var(--muted-text)' }}>
                  {catEnabledCount} / {items.length} enabled
                </span>
              </button>

              {isExpanded && (
                <div className="divide-y border-t" style={{ borderColor: 'var(--border-soft)' }}>
                  {items.map((feat) => {
                    const enabled = draftEnabled.has(feat.key);
                    const locked = lockedSet.has(feat.key);
                    const disabledToggle = !isAdmin || feat.mandatory || locked;

                    return (
                      <div
                        key={feat.key}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold" style={{ color: 'var(--body)' }}>
                              {feat.name}
                            </span>
                            {feat.mandatory && (
                              <Badge tone="indigo">
                                <ShieldCheck className="h-3 w-3 mr-1 inline" />
                                Mandatory
                              </Badge>
                            )}
                            {locked && (
                              <Badge tone="amber">
                                <Lock className="h-3 w-3 mr-1 inline" />
                                {feat.requiredPlanLabel ?? 'Upgrade Required'}
                              </Badge>
                            )}
                          </div>
                          <p className="text-xs" style={{ color: 'var(--muted-text)' }}>
                            {feat.description}
                          </p>
                          {feat.dependencies.length > 0 && (
                            <p className="text-[11px]" style={{ color: 'var(--faint)' }}>
                              Requires:{' '}
                              {feat.dependencies
                                .map((d) => FEATURE_MAP.get(d)?.name ?? d)
                                .join(', ')}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-3 shrink-0 self-end sm:self-center">
                          {locked && (
                            <Link
                              to="/plans"
                              className="text-xs font-semibold text-indigo-600 hover:underline"
                            >
                              Upgrade
                            </Link>
                          )}
                          <button
                            type="button"
                            role="switch"
                            aria-checked={enabled}
                            aria-label={`Toggle ${feat.name}`}
                            disabled={disabledToggle}
                            onClick={() => handleToggle(feat)}
                            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                              enabled ? 'bg-indigo-600' : 'bg-slate-300'
                            } ${disabledToggle ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                          >
                            <span
                              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                                enabled ? 'translate-x-6' : 'translate-x-1'
                              }`}
                            />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Dependency Confirmation Dialog */}
      {pendingDep && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-900/50 p-4">
          <div
            className="w-full max-w-md rounded-2xl border p-5 shadow-xl space-y-4"
            style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
          >
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h3 className="text-sm font-bold" style={{ color: 'var(--body)' }}>
                  {pendingDep.type === 'enable'
                    ? 'Enable Required Dependencies?'
                    : 'Disable Dependent Features?'}
                </h3>
                <p className="text-xs" style={{ color: 'var(--muted-text)' }}>
                  {pendingDep.type === 'enable'
                    ? `Enabling ${FEATURE_MAP.get(pendingDep.target)?.name ?? pendingDep.target} also requires enabling:`
                    : `Disabling ${FEATURE_MAP.get(pendingDep.target)?.name ?? pendingDep.target} will also disable these dependent features:`}
                </p>
              </div>
            </div>

            <ul className="space-y-1 rounded-xl border p-3 text-xs" style={{ borderColor: 'var(--border-soft)', background: 'var(--subtle)' }}>
              {pendingDep.related.map((key) => (
                <li key={key} className="font-semibold" style={{ color: 'var(--body)' }}>
                  • {FEATURE_MAP.get(key)?.name ?? key}
                </li>
              ))}
            </ul>

            <div className="flex justify-end gap-2">
              <Button variant="secondary" size="sm" onClick={() => setPendingDep(null)}>
                Cancel
              </Button>
              <Button size="sm" onClick={confirmDependencyAction}>
                Confirm
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Preset Preview Dialog */}
      {previewPreset && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-900/50 p-4">
          <div
            className="w-full max-w-lg rounded-2xl border p-5 shadow-xl space-y-4 max-h-[85vh] flex flex-col"
            style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-bold" style={{ color: 'var(--body)' }}>
                  Apply Preset: {previewPreset.name}
                </h3>
                <p className="text-xs mt-0.5" style={{ color: 'var(--muted-text)' }}>
                  {previewPreset.description}
                </p>
              </div>
              <button type="button" onClick={() => setPreviewPreset(null)}>
                <X className="h-4 w-4" style={{ color: 'var(--faint)' }} />
              </button>
            </div>

            <div className="overflow-y-auto space-y-1.5 rounded-xl border p-3 text-xs" style={{ borderColor: 'var(--border-soft)', background: 'var(--subtle)' }}>
              <p className="font-bold mb-1" style={{ color: 'var(--body)' }}>
                Modules included ({previewPreset.features.length}):
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                {previewPreset.features.map((key) => {
                  const locked = lockedSet.has(key);
                  return (
                    <div key={key} className="flex items-center gap-1.5" style={{ color: locked ? 'var(--faint)' : 'var(--body)' }}>
                      {locked ? <Lock className="h-3 w-3 text-amber-500 shrink-0" /> : <CheckCircle2 className="h-3 w-3 text-emerald-600 shrink-0" />}
                      <span className="truncate">{FEATURE_MAP.get(key)?.name ?? key}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="secondary" size="sm" onClick={() => setPreviewPreset(null)}>
                Cancel
              </Button>
              <Button
                size="sm"
                loading={saving}
                onClick={() => handleApplyPreset(previewPreset.key)}
              >
                Apply Preset
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FeatureManagement;
