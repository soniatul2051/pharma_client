import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  Pill,
  Mail,
  Lock,
  User,
  Phone,
  Building2,
  Send,
  ArrowLeft,
  ArrowRight,
  ShieldCheck,
  Package,
  ClipboardList,
  FileText,
  BarChart3,
  Users,
  Truck,
} from 'lucide-react';
import { useSessionStore } from '../store/sessionStore';
import * as authApi from '../api/auth.api';
import { applySession, persistLoginResult } from '../api/session';
import { PasswordInput } from '@/shared/ui/PasswordInput';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { OPTIONAL_MODULE_CATALOG, ALL_OPTIONAL_MODULES, type OptionalModule } from '@/shared/types';

const HIGHLIGHTS = [
  { icon: Users, title: 'Patient & Customer Records', desc: 'Every purchase, prescription and visit.' },
  { icon: ClipboardList, title: 'Doctor & Prescription Tracking', desc: 'From doctor visit to dispense, tracked.' },
  { icon: FileText, title: 'Billing & GST Invoicing', desc: 'Fast POS billing with compliant invoices.' },
  { icon: Package, title: 'Inventory & Stock Control', desc: 'Batches, expiry tracking & purchase orders.' },
  { icon: ShieldCheck, title: 'Regulatory Compliance', desc: 'Licenses, schedule drugs & audit trails.' },
  { icon: Building2, title: 'Multi-Branch Management', desc: 'Every branch, one login.' },
  { icon: BarChart3, title: 'Sales & Profit Reporting', desc: 'Real-time business analytics.' },
  { icon: Truck, title: 'Stock Transfers', desc: 'Move stock between branches seamlessly.' },
];

const TAGLINES = [
  'Run your pharmacy, effortlessly.',
  'From prescription to invoice — in sync.',
  'Every batch, tracked to the expiry date.',
  'Billing, inventory & compliance — together.',
];

function useTypewriter(phrases: string[]) {
  const [text, setText] = useState('');
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const current = phrases[phraseIndex] ?? '';
    const typingSpeed = isDeleting ? 28 : 45;
    const atFullPhrase = !isDeleting && text === current;
    const atEmpty = isDeleting && text === '';
    const delay = atFullPhrase ? 1600 : atEmpty ? 400 : typingSpeed;

    const timer = setTimeout(() => {
      if (atFullPhrase) {
        setIsDeleting(true);
        return;
      }
      if (atEmpty) {
        setIsDeleting(false);
        setPhraseIndex((prev) => (prev + 1) % phrases.length);
        return;
      }
      setText(current.slice(0, text.length + (isDeleting ? -1 : 1)));
    }, delay);

    return () => clearTimeout(timer);
  }, [text, isDeleting, phraseIndex, phrases]);

  return text;
}

type View = 'login' | 'otp' | 'register' | 'forgot' | 'reset';

export const Auth: React.FC = () => {
  const navigate = useNavigate();
  const currentUser = useSessionStore((s) => s.currentUser);
  const [view, setView] = useState<View>('login');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const typedTagline = useTypewriter(TAGLINES);

  // AuthGuard redirects here based on the pre-bootstrap currentUser (null), so
  // a hard refresh with a still-valid session lands on /login before
  // SessionBootstrap's async fetch resolves. Once it resolves, follow it.
  useEffect(() => {
    if (currentUser) navigate('/', { replace: true });
  }, [currentUser]);

  // Login inputs
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  // FR-1.2: phone is an additional alternative to the primary email login.
  const [loginMethod, setLoginMethod] = useState<'email' | 'phone'>('email');
  const [loginPhone, setLoginPhone] = useState('');

  // OTP (2FA) inputs
  const [otp, setOtp] = useState('');

  // Register (business + owner) inputs
  const [businessName, setBusinessName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [ownerPhone, setOwnerPhone] = useState('');
  const [ownerPassword, setOwnerPassword] = useState('');
  const [enabledModules, setEnabledModules] = useState<OptionalModule[]>(ALL_OPTIONAL_MODULES);
  const [regSuccess, setRegSuccess] = useState(false);

  // Forgot/reset inputs
  const [resetOtp, setResetOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [resetSuccess, setResetSuccess] = useState(false);

  const toggleModule = (key: OptionalModule) => {
    setEnabledModules((prev) => (prev.includes(key) ? prev.filter((m) => m !== key) : [...prev, key]));
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const identifier = loginMethod === 'email' ? { email } : { phone: loginPhone };
      const result = await authApi.login(identifier, password);
      if (result.requiresOtp) {
        // 2FA OTP is always keyed by the account's email (otp.service.ts),
        // even when the user authenticated with phone+password — capture it
        // here so the OTP-verify step below has the right identifier.
        if (result.email) setEmail(result.email);
        setView('otp');
        return;
      }
      if (result.user && result.accessToken) {
        persistLoginResult(result);
        await applySession(result.user);
        navigate('/');
      }
    } catch (err) {
      setError(apiErrorMessage(err, loginMethod === 'email' ? 'Invalid email or password.' : 'Invalid phone number or password.'));
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const result = await authApi.verifyOtpLogin(email, otp);
      if (result.user && result.accessToken) {
        persistLoginResult(result);
        await applySession(result.user);
        navigate('/');
      }
    } catch (err) {
      setError(apiErrorMessage(err, 'Invalid or expired code.'));
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await authApi.registerBusiness({
        businessName,
        ownerName,
        ownerEmail,
        ownerPhone,
        ownerPassword,
        enabledModules,
      });
      setRegSuccess(true);
    } catch (err) {
      setError(apiErrorMessage(err, 'Registration failed. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await authApi.requestPasswordReset(email);
      setView('reset');
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not send reset code.'));
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPassword || newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await authApi.resetPassword(email, resetOtp, newPassword);
      setResetSuccess(true);
    } catch (err) {
      setError(apiErrorMessage(err, 'Password reset failed.'));
    } finally {
      setLoading(false);
    }
  };

  const inputBase =
    'w-full py-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 placeholder-slate-400 text-[13.5px] focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-400 transition-colors';
  const labelClass = 'block text-[11px] font-bold text-slate-500 uppercase tracking-wide mb-1.5';
  const primaryButtonClass =
    'w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white py-2.5 rounded-xl text-[13.5px] font-bold transition-colors disabled:opacity-60';

  const BrandMark = ({ className = 'h-14 w-14' }: { className?: string }) => (
    <span className={`inline-flex items-center justify-center rounded-2xl bg-white/10 border border-white/10 text-white ${className}`}>
      <Pill className="h-1/2 w-1/2" />
    </span>
  );

  const ErrorBanner = () =>
    error ? (
      <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-xs">{error}</div>
    ) : null;

  // ── LOGIN — split hero + card, mirrors the main CRM's LoginForm layout ──
  if (view === 'login') {
    return (
      <div className="min-h-screen flex bg-slate-50">
        {/* Left — brand panel (desktop only) */}
        <div className="hidden lg:flex lg:w-[46%] xl:w-[50%] relative overflow-hidden bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900">
          <div
            className="absolute inset-0 opacity-[0.15]"
            style={{
              backgroundImage:
                'radial-gradient(circle at 20% 20%, white 1px, transparent 1px), radial-gradient(circle at 80% 60%, white 1px, transparent 1px)',
              backgroundSize: '32px 32px',
            }}
          />
          <div className="absolute -top-24 -right-24 h-96 w-96 rounded-full bg-indigo-500/20 blur-3xl" />
          <div className="absolute -bottom-32 -left-24 h-96 w-96 rounded-full bg-purple-500/10 blur-3xl" />

          <div className="relative z-10 flex flex-col justify-between w-full px-12 xl:px-16 py-14">
            <div className="flex items-center gap-3">
              <BrandMark />
              <span className="text-lg font-bold text-white tracking-tight">PharmaCore</span>
            </div>

            <div className="max-w-xl">
              <h1 className="text-3xl xl:text-4xl font-bold text-white leading-tight mb-4 min-h-[80px] xl:min-h-[96px]">
                <span className="bg-gradient-to-r from-indigo-300 to-purple-300 bg-clip-text text-transparent">
                  {typedTagline}
                </span>
                <span className="inline-block w-[3px] h-[0.85em] bg-indigo-300 ml-1 align-middle animate-pulse" />
              </h1>
              <p className="text-[15px] text-slate-300 leading-relaxed mb-9">
                One platform for billing, inventory, purchasing, customers and compliance — built for pharmacy operations.
              </p>

              <div className="grid grid-cols-1 xl:grid-cols-2 gap-x-6 gap-y-4">
                {HIGHLIGHTS.map((item) => (
                  <div key={item.title} className="flex items-start gap-3">
                    <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-white/10 border border-white/10">
                      <item.icon className="h-[13px] w-[13px] text-indigo-300" />
                    </div>
                    <div>
                      <h3 className="text-[13px] font-semibold text-white leading-snug">{item.title}</h3>
                      <p className="text-[11.5px] text-slate-400 leading-snug mt-0.5">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2 text-slate-400 text-[12.5px]">
              <ShieldCheck className="h-4 w-4 text-indigo-300" />
              <span>Built for pharmacy operations, end to end.</span>
            </div>
          </div>
        </div>

        {/* Right — login form */}
        <div className="flex-1 flex flex-col items-center justify-center px-5 py-10 sm:px-8">
          <div className="w-full max-w-[400px]">
            <div className="lg:hidden flex justify-center mb-8">
              <BrandMark className="h-14 w-14 bg-indigo-600 border-none" />
            </div>

            <div className="bg-white rounded-2xl shadow-xl shadow-slate-200/60 border border-slate-200 p-7 sm:p-8">
              <div className="mb-7">
                <h2 className="text-xl font-bold text-slate-900">Welcome back</h2>
                <p className="text-[13px] text-slate-500 mt-1">Sign in to your PharmaCore account</p>
              </div>

              <ErrorBanner />

              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">
                      {loginMethod === 'email' ? 'Email address' : 'Phone number'}
                    </label>
                    <button
                      type="button"
                      onClick={() => { setLoginMethod((m) => (m === 'email' ? 'phone' : 'email')); setError(''); }}
                      className="text-[12px] font-semibold text-indigo-600 hover:text-indigo-700"
                    >
                      {loginMethod === 'email' ? 'Use phone instead' : 'Use email instead'}
                    </button>
                  </div>
                  {loginMethod === 'email' ? (
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className={`${inputBase} pl-10 pr-3`}
                        placeholder="jane@sunrisemedicals.com"
                      />
                    </div>
                  ) : (
                    <div className="relative">
                      <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                      <input
                        type="tel"
                        required
                        value={loginPhone}
                        onChange={(e) => setLoginPhone(e.target.value)}
                        className={`${inputBase} pl-10 pr-3`}
                        placeholder="9876543210"
                      />
                    </div>
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">Password</label>
                    <button
                      type="button"
                      onClick={() => {
                        setView('forgot');
                        setError('');
                      }}
                      className="text-[12px] font-semibold text-indigo-600 hover:text-indigo-700"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 z-10" />
                    <PasswordInput
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className={`${inputBase} pl-10`}
                      placeholder="••••••••"
                    />
                  </div>
                </div>

                <button type="submit" disabled={loading} className={primaryButtonClass}>
                  {!loading && <ArrowRight className="h-3.5 w-3.5" />}
                  {loading ? 'Signing in…' : 'Log In'}
                </button>
              </form>

              <div className="mt-6 pt-5 border-t border-slate-100">
                <p className="text-center text-[13px] text-slate-500">
                  New pharmacy?{' '}
                  <button
                    onClick={() => {
                      setView('register');
                      setError('');
                    }}
                    className="font-semibold text-indigo-600 hover:text-indigo-700 transition-colors"
                  >
                    Set up your business
                  </button>
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ── REGISTER — gradient hero + form card, mirrors the main CRM's RegisterForm layout ──
  if (view === 'register') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100">
        <div className="flex flex-col lg:flex-row min-h-screen">
          {/* Left — hero */}
          <div className="lg:flex-1 bg-gradient-to-br from-blue-600 via-indigo-700 to-purple-800 p-8 lg:p-12 overflow-y-auto">
            <div className="max-w-2xl mx-auto">
              <div className="mb-8 flex items-center gap-3">
                <BrandMark className="h-12 w-12" />
                <span className="text-lg font-bold text-white tracking-tight">PharmaCore</span>
              </div>

              <div className="mb-8">
                <h1 className="text-3xl lg:text-4xl font-bold text-white mb-4 leading-tight">
                  Set up your pharmacy workspace
                </h1>
                <p className="text-lg text-blue-100 mb-6 leading-relaxed">
                  Create your business, an Owner account and a default branch — ready to bill in minutes.
                </p>

                <div className="grid grid-cols-3 gap-4 mb-8">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-white">1</div>
                    <div className="text-sm text-blue-200">Owner Account</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-white">Auto</div>
                    <div className="text-sm text-blue-200">Default Branch</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-white">Full</div>
                    <div className="text-sm text-blue-200">Access</div>
                  </div>
                </div>
              </div>

              <div>
                <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-green-400" />
                  Everything you need to run your pharmacy
                </h2>
                <div className="grid grid-cols-1 gap-3">
                  {HIGHLIGHTS.slice(0, 6).map((feature) => (
                    <div
                      key={feature.title}
                      className="flex items-start gap-3 p-3 rounded-lg bg-white/10 backdrop-blur-sm hover:bg-white/20 transition-all duration-300"
                    >
                      <feature.icon className="h-5 w-5 text-yellow-400 flex-shrink-0" />
                      <div>
                        <h3 className="font-semibold text-white text-sm">{feature.title}</h3>
                        <p className="text-xs text-blue-200">{feature.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-8 pt-6 border-t border-white/20">
                <p className="text-sm text-blue-200 flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4" />
                  Billing, inventory, customers, purchasing & compliance are always included.
                </p>
              </div>
            </div>
          </div>

          {/* Right — registration form */}
          <div className="lg:flex-1 flex items-center justify-center p-4 sm:p-6 lg:p-8">
            <div className="w-full max-w-2xl">
              <div className="bg-white rounded-2xl shadow-2xl p-6 md:p-8 border border-gray-200">
                <button
                  onClick={() => {
                    setView('login');
                    setError('');
                    setRegSuccess(false);
                  }}
                  className="flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-700 mb-4"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Back to login
                </button>

                {regSuccess ? (
                  <div className="text-center py-4 space-y-3">
                    <div className="inline-flex h-12 w-12 rounded-full bg-emerald-50 text-emerald-600 items-center justify-center border border-emerald-200">
                      <CheckCircle2 className="h-6 w-6" />
                    </div>
                    <h3 className="text-lg font-bold text-gray-900">Business registered!</h3>
                    <p className="text-gray-500 text-sm leading-relaxed max-w-sm mx-auto">
                      Your pharmacy and Owner account have been created, along with a default branch. Log in to start
                      billing.
                    </p>
                    <button
                      onClick={() => {
                        setView('login');
                        setEmail(ownerEmail);
                        setRegSuccess(false);
                      }}
                      className={`${primaryButtonClass} max-w-xs mx-auto`}
                    >
                      Proceed to Login
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="text-center mb-6">
                      <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-2">Set up your pharmacy</h2>
                      <p className="text-sm text-gray-600">
                        This creates your business workspace, an Owner account, and a default branch.
                      </p>
                    </div>

                    <ErrorBanner />

                    <form onSubmit={handleRegister} className="space-y-5">
                      <div>
                        <label className={labelClass}>
                          Pharmacy / Business Name <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                          <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                          <input
                            type="text"
                            required
                            value={businessName}
                            onChange={(e) => setBusinessName(e.target.value)}
                            className={`${inputBase} pl-10 pr-3`}
                            placeholder="Sunrise Medicals"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className={labelClass}>
                            Your Full Name <span className="text-red-500">*</span>
                          </label>
                          <div className="relative">
                            <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                            <input
                              type="text"
                              required
                              value={ownerName}
                              onChange={(e) => setOwnerName(e.target.value)}
                              className={`${inputBase} pl-10 pr-3`}
                              placeholder="Jane Doe"
                            />
                          </div>
                        </div>
                        <div>
                          <label className={labelClass}>
                            Your Email <span className="text-red-500">*</span>
                          </label>
                          <div className="relative">
                            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                            <input
                              type="email"
                              required
                              value={ownerEmail}
                              onChange={(e) => setOwnerEmail(e.target.value)}
                              className={`${inputBase} pl-10 pr-3`}
                              placeholder="jane@sunrisemedicals.com"
                            />
                          </div>
                        </div>
                      </div>

                      <div>
                        <label className={labelClass}>
                          Your Phone Number <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                          <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                          <input
                            type="tel"
                            required
                            value={ownerPhone}
                            onChange={(e) => setOwnerPhone(e.target.value)}
                            className={`${inputBase} pl-10 pr-3`}
                            placeholder="9876543210"
                          />
                        </div>
                      </div>

                      <div>
                        <label className={labelClass}>
                          Password <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 z-10" />
                          <PasswordInput
                            required
                            minLength={6}
                            value={ownerPassword}
                            onChange={(e) => setOwnerPassword(e.target.value)}
                            className={`${inputBase} pl-10`}
                            placeholder="Create a strong password"
                          />
                        </div>
                        <p className="mt-1 text-xs text-gray-500">Password must be at least 6 characters long</p>
                      </div>

                      <div className="pt-1">
                        <label className={labelClass}>Which features do you need?</label>
                        <p className="text-xs text-gray-500 mb-2">
                          Uncheck anything you don't need — you can change this anytime in Settings. Billing,
                          inventory, customers, purchasing, and compliance are always included.
                        </p>
                        <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                          {OPTIONAL_MODULE_CATALOG.map((mod) => (
                            <label
                              key={mod.key}
                              className="flex items-start gap-2.5 p-2 rounded-lg border border-gray-200 hover:bg-gray-50 cursor-pointer"
                            >
                              <input
                                type="checkbox"
                                checked={enabledModules.includes(mod.key)}
                                onChange={() => toggleModule(mod.key)}
                                className="mt-0.5 h-3.5 w-3.5 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                              />
                              <span>
                                <span className="block text-xs font-semibold text-gray-700">{mod.label}</span>
                                <span className="block text-[10px] text-gray-400">{mod.description}</span>
                              </span>
                            </label>
                          ))}
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={loading}
                        className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white py-2.5 rounded-lg font-semibold transition-all duration-200 transform hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
                      >
                        {!loading && <ArrowRight className="h-4 w-4" />}
                        {loading ? 'Registering…' : 'Create Business'}
                      </button>
                    </form>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ── OTP / FORGOT / RESET — centered card, mirrors the main CRM's ForgotPassword layout ──
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center">
          <BrandMark className="h-14 w-14 bg-indigo-600 border-none" />
        </div>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 shadow-xl rounded-2xl sm:px-10 border border-gray-200">
          <button
            onClick={() => {
              setView('login');
              setError('');
              setOtp('');
              setResetSuccess(false);
            }}
            className="flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-700 mb-5"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to login
          </button>

          {view === 'otp' && (
            <>
              <div className="text-center mb-6">
                <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-blue-100 mb-4">
                  <Mail className="h-6 w-6 text-blue-600" />
                </div>
                <h2 className="text-2xl font-bold text-gray-900">Enter verification code</h2>
                <p className="mt-2 text-sm text-gray-600 leading-relaxed">
                  Two-factor login is enabled for this account.
                  <br />
                  Enter the 6-digit code sent to <span className="font-semibold text-gray-900">{email}</span>
                </p>
              </div>

              <ErrorBanner />

              <form className="space-y-5" onSubmit={handleVerifyOtp}>
                <div>
                  <label className={labelClass}>OTP Code</label>
                  <input
                    type="text"
                    required
                    inputMode="numeric"
                    pattern="\d{6}"
                    maxLength={6}
                    autoFocus
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                    placeholder="Enter 6-digit OTP"
                    className="w-full px-4 py-2.5 text-center text-2xl tracking-wider rounded-lg border border-gray-300 bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 px-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg hover:from-blue-700 hover:to-indigo-700 transition-all font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? 'Verifying…' : 'Verify & Log In'}
                </button>
              </form>
            </>
          )}

          {view === 'forgot' && (
            <>
              <div className="text-center mb-6">
                <h2 className="text-2xl md:text-3xl font-bold text-gray-900">Forgot Password?</h2>
                <p className="mt-2 text-sm text-gray-600">
                  No worries! Enter your email and we'll send you a verification code.
                </p>
              </div>

              <ErrorBanner />

              <form className="space-y-5" onSubmit={handleForgot}>
                <div>
                  <label className={labelClass}>Email Address</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className={`${inputBase} pl-10 pr-3`}
                      placeholder="jane@sunrisemedicals.com"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white py-2.5 rounded-lg font-semibold transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Send className="h-3.5 w-3.5" />
                  {loading ? 'Sending…' : 'Send Reset Code'}
                </button>
              </form>
            </>
          )}

          {view === 'reset' && (
            <>
              {resetSuccess ? (
                <div className="text-center py-2 space-y-3">
                  <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-green-100 mb-1">
                    <CheckCircle2 className="h-6 w-6 text-green-600" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900">Password changed!</h3>
                  <p className="text-gray-600 text-sm leading-relaxed">You can now log in with your new password.</p>
                  <button
                    onClick={() => {
                      setView('login');
                      setResetSuccess(false);
                    }}
                    className={primaryButtonClass}
                  >
                    Go to Login
                  </button>
                </div>
              ) : (
                <>
                  <div className="text-center mb-6">
                    <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-blue-100 mb-4">
                      <ShieldCheck className="h-6 w-6 text-blue-600" />
                    </div>
                    <h3 className="text-2xl font-bold text-gray-900">Reset Your Password</h3>
                    <p className="text-sm text-gray-600 mt-1">Enter the code we sent you and choose a new password</p>
                  </div>

                  <ErrorBanner />

                  <form className="space-y-4" onSubmit={handleReset}>
                    <div>
                      <label className={labelClass}>Verification Code</label>
                      <input
                        type="text"
                        required
                        inputMode="numeric"
                        pattern="\d{6}"
                        maxLength={6}
                        value={resetOtp}
                        onChange={(e) => setResetOtp(e.target.value.replace(/\D/g, ''))}
                        placeholder="123456"
                        className="w-full px-4 py-2.5 text-center text-2xl tracking-wider rounded-lg border border-gray-300 bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                      />
                    </div>

                    <div>
                      <label className={labelClass}>New Password</label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 z-10" />
                        <PasswordInput
                          required
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          className={`${inputBase} pl-10`}
                          placeholder="Enter new password"
                        />
                      </div>
                    </div>

                    <div>
                      <label className={labelClass}>Confirm Password</label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 z-10" />
                        <PasswordInput
                          required
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          className={`${inputBase} pl-10`}
                          placeholder="Confirm your new password"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-2.5 px-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg hover:from-blue-700 hover:to-indigo-700 transition-all font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {loading ? 'Resetting Password…' : 'Reset Password'}
                    </button>
                  </form>
                </>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default Auth;
