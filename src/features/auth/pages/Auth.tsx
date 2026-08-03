import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Pill } from 'lucide-react';
import { useSessionStore } from '../store/sessionStore';
import * as authApi from '../api/auth.api';
import { applySession, persistLoginResult } from '../api/session';
import { PasswordInput } from '@/shared/ui/PasswordInput';
import { apiErrorMessage } from '@/shared/lib/apiClient';
import { OPTIONAL_MODULE_CATALOG, ALL_OPTIONAL_MODULES, type OptionalModule } from '@/shared/types';

type View = 'login' | 'otp' | 'register' | 'forgot' | 'reset';

export const Auth: React.FC = () => {
  const navigate = useNavigate();
  const currentUser = useSessionStore((s) => s.currentUser);
  const [view, setView] = useState<View>('login');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // AuthGuard redirects here based on the pre-bootstrap currentUser (null), so
  // a hard refresh with a still-valid session lands on /login before
  // SessionBootstrap's async fetch resolves. Once it resolves, follow it.
  useEffect(() => {
    if (currentUser) navigate('/', { replace: true });
  }, [currentUser]);

  // Login inputs
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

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
      const result = await authApi.login(email, password);
      if (result.requiresOtp) {
        setView('otp');
        return;
      }
      if (result.user && result.accessToken) {
        persistLoginResult(result);
        await applySession(result.user);
        navigate('/');
      }
    } catch (err) {
      setError(apiErrorMessage(err, 'Invalid email or password.'));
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

  const inputClass =
    'block w-full h-10 px-3 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-slate-800 placeholder-slate-400 text-sm';
  const labelClass = 'block text-xs font-semibold text-slate-600 mb-1.5';
  const primaryButtonClass =
    'w-full h-11 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-60';

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100 p-6 font-sans text-slate-800">
      <div className={view === 'register' ? 'w-full max-w-md' : 'w-full max-w-sm'}>
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-7">

          {/* LOGIN */}
          {view === 'login' && (
            <div>
              <div className="flex flex-col items-center mb-5 text-center">
                <span className="h-12 w-12 rounded-xl bg-indigo-600 text-white flex items-center justify-center mb-3">
                  <Pill className="h-6 w-6" />
                </span>
                <h2 className="text-lg font-bold text-slate-800">Welcome back</h2>
                <p className="text-xs text-slate-400 mt-0.5">Sign in to your PharmaCore account</p>
              </div>

              {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-xs">{error}</div>}

              <form onSubmit={handleLogin} className="space-y-3.5">
                <div>
                  <label className={labelClass}>Email address</label>
                  <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} placeholder="jane@sunrisemedicals.com" />
                </div>
                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <label className="block text-xs font-semibold text-slate-600">Password</label>
                    <button type="button" onClick={() => { setView('forgot'); setError(''); }} className="text-xs font-semibold text-indigo-600 hover:text-indigo-700">
                      Forgot password?
                    </button>
                  </div>
                  <PasswordInput required value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass} placeholder="••••••••" />
                </div>
                <button type="submit" disabled={loading} className={primaryButtonClass}>
                  {loading ? 'Signing in…' : 'Log In'}
                </button>
              </form>

              <div className="text-center mt-4 text-xs text-slate-400">
                New pharmacy?{' '}
                <button onClick={() => { setView('register'); setError(''); }} className="text-indigo-600 font-semibold hover:text-indigo-700">
                  Set up your business
                </button>
              </div>
            </div>
          )}

          {/* 2FA OTP */}
          {view === 'otp' && (
            <div>
              <button onClick={() => { setView('login'); setError(''); setOtp(''); }} className="flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-700 mb-4">
                &larr; Back to login
              </button>
              <div className="mb-5">
                <h2 className="text-lg font-bold text-slate-800">Enter verification code</h2>
                <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">Two-factor login is enabled for this account. Enter the 6-digit code sent to your email.</p>
              </div>
              {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-xs">{error}</div>}
              <form onSubmit={handleVerifyOtp} className="space-y-3.5">
                <div>
                  <label className={labelClass}>6-digit code</label>
                  <input type="text" required inputMode="numeric" pattern="\d{6}" maxLength={6} value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))} className={inputClass} placeholder="123456" />
                </div>
                <button type="submit" disabled={loading} className={primaryButtonClass}>
                  {loading ? 'Verifying…' : 'Verify & Log In'}
                </button>
              </form>
            </div>
          )}

          {/* REGISTER (business + owner onboarding) */}
          {view === 'register' && (
            <div>
              <button onClick={() => { setView('login'); setError(''); setRegSuccess(false); }} className="flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-700 mb-4">
                &larr; Back to login
              </button>

              {regSuccess ? (
                <div className="text-center py-4 space-y-3">
                  <div className="inline-flex h-12 w-12 rounded-full bg-emerald-50 text-emerald-600 items-center justify-center border border-emerald-200">
                    <CheckCircle2 className="h-6 w-6" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-800">Business registered!</h3>
                  <p className="text-slate-400 text-xs leading-relaxed">
                    Your pharmacy and Owner account have been created, along with a default branch. Log in to start billing.
                  </p>
                  <button onClick={() => { setView('login'); setEmail(ownerEmail); setRegSuccess(false); }} className={primaryButtonClass}>
                    Proceed to Login
                  </button>
                </div>
              ) : (
                <div>
                  <div className="mb-5">
                    <h2 className="text-lg font-bold text-slate-800">Set up your pharmacy</h2>
                    <p className="text-xs text-slate-400 mt-0.5">This creates your business workspace, an Owner account, and a default branch.</p>
                  </div>

                  {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-xs">{error}</div>}

                  <form onSubmit={handleRegister} className="space-y-3.5">
                    <div>
                      <label className={labelClass}>Pharmacy / Business Name</label>
                      <input type="text" required value={businessName} onChange={(e) => setBusinessName(e.target.value)} className={inputClass} placeholder="Sunrise Medicals" />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className={labelClass}>Your Full Name</label>
                        <input type="text" required value={ownerName} onChange={(e) => setOwnerName(e.target.value)} className={inputClass} placeholder="Jane Doe" />
                      </div>
                      <div>
                        <label className={labelClass}>Your Email</label>
                        <input type="email" required value={ownerEmail} onChange={(e) => setOwnerEmail(e.target.value)} className={inputClass} placeholder="jane@sunrisemedicals.com" />
                      </div>
                    </div>

                    <div>
                      <label className={labelClass}>Your Phone Number</label>
                      <input type="tel" required value={ownerPhone} onChange={(e) => setOwnerPhone(e.target.value)} className={inputClass} placeholder="9876543210" />
                    </div>

                    <div>
                      <label className={labelClass}>Password</label>
                      <PasswordInput required minLength={6} value={ownerPassword} onChange={(e) => setOwnerPassword(e.target.value)} className={inputClass} placeholder="••••••••" />
                      <p className="mt-1 text-[10px] text-slate-400">At least 6 characters.</p>
                    </div>

                    <div className="pt-1">
                      <label className={labelClass}>Which features do you need?</label>
                      <p className="text-[10px] text-slate-400 mb-2">Uncheck anything you don't need — you can change this anytime in Settings. Billing, inventory, customers, purchasing, and compliance are always included.</p>
                      <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                        {OPTIONAL_MODULE_CATALOG.map((mod) => (
                          <label key={mod.key} className="flex items-start gap-2.5 p-2 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={enabledModules.includes(mod.key)}
                              onChange={() => toggleModule(mod.key)}
                              className="mt-0.5 h-3.5 w-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                            />
                            <span>
                              <span className="block text-xs font-semibold text-slate-700">{mod.label}</span>
                              <span className="block text-[10px] text-slate-400">{mod.description}</span>
                            </span>
                          </label>
                        ))}
                      </div>
                    </div>

                    <button type="submit" disabled={loading} className={primaryButtonClass}>
                      {loading ? 'Registering…' : 'Create Business'}
                    </button>
                  </form>
                </div>
              )}
            </div>
          )}

          {/* FORGOT PASSWORD */}
          {view === 'forgot' && (
            <div>
              <button onClick={() => { setView('login'); setError(''); }} className="flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-700 mb-4">
                &larr; Back to login
              </button>
              <div className="mb-5">
                <h2 className="text-lg font-bold text-slate-800">Reset your password</h2>
                <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">Enter your email address and we'll send a verification code.</p>
              </div>
              {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-xs">{error}</div>}
              <form onSubmit={handleForgot} className="space-y-3.5">
                <div>
                  <label className={labelClass}>Email Address</label>
                  <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} placeholder="jane@sunrisemedicals.com" />
                </div>
                <button type="submit" disabled={loading} className={primaryButtonClass}>
                  {loading ? 'Sending…' : 'Send Reset Code'}
                </button>
              </form>
            </div>
          )}

          {/* RESET PASSWORD */}
          {view === 'reset' && (
            <div>
              <button onClick={() => { setView('login'); setError(''); setResetSuccess(false); }} className="flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-700 mb-4">
                &larr; Back to login
              </button>

              {resetSuccess ? (
                <div className="text-center py-4 space-y-3">
                  <div className="inline-flex h-12 w-12 rounded-full bg-emerald-50 text-emerald-600 items-center justify-center border border-emerald-200">
                    <CheckCircle2 className="h-6 w-6" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-800">Password changed!</h3>
                  <p className="text-slate-400 text-xs leading-relaxed">You can now log in with your new password.</p>
                  <button onClick={() => { setView('login'); setResetSuccess(false); }} className={primaryButtonClass}>
                    Go to Login
                  </button>
                </div>
              ) : (
                <div>
                  <div className="mb-5">
                    <h2 className="text-lg font-bold text-slate-800">Set a new password</h2>
                    <p className="text-xs text-slate-400 mt-0.5">Enter the code we sent you and choose a new password.</p>
                  </div>
                  {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-xs">{error}</div>}
                  <form onSubmit={handleReset} className="space-y-3.5">
                    <div>
                      <label className={labelClass}>Verification Code</label>
                      <input type="text" required inputMode="numeric" pattern="\d{6}" maxLength={6} value={resetOtp} onChange={(e) => setResetOtp(e.target.value.replace(/\D/g, ''))} className={inputClass} placeholder="123456" />
                    </div>
                    <div>
                      <label className={labelClass}>New Password</label>
                      <PasswordInput required value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className={inputClass} placeholder="••••••••" />
                    </div>
                    <div>
                      <label className={labelClass}>Confirm New Password</label>
                      <PasswordInput required value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className={inputClass} placeholder="••••••••" />
                    </div>
                    <button type="submit" disabled={loading} className={primaryButtonClass}>
                      {loading ? 'Resetting…' : 'Reset Password'}
                    </button>
                  </form>
                </div>
              )}
            </div>
          )}

        </div>
      </div>
    </div>
  );
};

export default Auth;
