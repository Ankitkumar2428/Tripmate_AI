import { useId, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Compass, Eye, EyeOff, ArrowRight, Loader2, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function AuthPage({ mode = 'login' }) {
  const isRegister = mode === 'register';
  const { login, register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const nameRef = useRef(null);
  const emailRef = useRef(null);
  const passwordRef = useRef(null);

  const nameId = useId();
  const emailId = useId();
  const passwordId = useId();
  const passwordRulesId = useId();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (isRegister && name.trim().length < 2) {
      setErrorMsg('Please enter your full name (at least 2 characters).');
      nameRef.current?.focus();
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErrorMsg('Enter an email address in the format you@example.com.');
      emailRef.current?.focus();
      return;
    }

    if (password.length < 8) {
      setErrorMsg('Password must be at least 8 characters long.');
      passwordRef.current?.focus();
      return;
    }

    setSubmitting(true);
    try {
      if (isRegister) {
        await register(name.trim(), email.trim(), password);
        showToast('Welcome to TripMate AI! Your account is ready.', 'success');
      } else {
        await login(email.trim(), password);
        showToast('Signed in successfully.', 'success');
      }

      const prefill = location.state?.prefill;
      if (prefill) {
        navigate('/plan', { state: { prefill }, replace: true });
      } else {
        const dest = location.state?.from?.pathname || '/dashboard';
        navigate(dest, { replace: true });
      }
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Authentication failed.';
      setErrorMsg(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center items-center px-4 py-12 relative overflow-hidden bg-[#060914]">
      <div className="pointer-events-none fixed inset-0">
        <div className="aurora-orb-1 absolute -top-32 left-1/4 w-96 h-96 rounded-full bg-violet-600/20 blur-[120px]" />
        <div className="aurora-orb-2 absolute bottom-0 right-1/4 w-96 h-96 rounded-full bg-cyan-500/15 blur-[120px]" />
      </div>

      <div className="relative z-10 w-full max-w-md">
        <Link to="/" className="flex items-center justify-center gap-2.5 mb-8">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 via-blue-500 to-cyan-400 flex items-center justify-center shadow-lg shadow-cyan-500/25">
            <Compass className="w-5 h-5 text-white" aria-hidden="true" />
          </div>
          <span className="text-xl font-bold text-white">
            TripMate <span className="text-cyan-300">AI</span>
          </span>
        </Link>

        <div className="glass-card rounded-3xl p-7 sm:p-8">
          <h1 className="text-2xl font-bold text-white">
            {isRegister ? 'Create your account' : 'Welcome back'}
          </h1>
          <p className="text-sm text-slate-400 mt-1.5">
            {isRegister
              ? 'Start planning personalized trips with 6 collaborating AI agents.'
              : 'Sign in to access your saved itineraries and AI travel assistant.'}
          </p>

          {errorMsg && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-xl bg-rose-500/10 border border-rose-400/35 px-4 py-3 text-sm text-rose-200"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
            {isRegister && (
              <div>
                <label htmlFor={nameId} className="block text-sm font-medium text-slate-200 mb-1.5">
                  Full name <span className="text-rose-400" aria-hidden="true">*</span>
                </label>
                <input
                  ref={nameRef}
                  id={nameId}
                  name="name"
                  type="text"
                  required
                  minLength={2}
                  autoComplete="name"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (errorMsg) setErrorMsg('');
                  }}
                  placeholder="Aarav Sharma"
                  className="w-full min-h-[48px] rounded-xl bg-slate-900/80 border border-slate-700/80 px-4 text-base text-white placeholder:text-slate-500"
                />
              </div>
            )}

            <div>
              <label htmlFor={emailId} className="block text-sm font-medium text-slate-200 mb-1.5">
                Email address <span className="text-rose-400" aria-hidden="true">*</span>
              </label>
              <input
                ref={emailRef}
                id={emailId}
                name="email"
                type="email"
                required
                autoComplete={isRegister ? 'username' : 'email'}
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errorMsg) setErrorMsg('');
                }}
                placeholder="you@example.com"
                className="w-full min-h-[48px] rounded-xl bg-slate-900/80 border border-slate-700/80 px-4 text-base text-white placeholder:text-slate-500"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor={passwordId} className="block text-sm font-medium text-slate-200">
                  Password <span className="text-rose-400" aria-hidden="true">*</span>
                </label>
              </div>
              {isRegister && (
                <p id={passwordRulesId} className="text-xs text-slate-400 mb-2">
                  Minimum 8 characters.
                </p>
              )}
              <div className="relative">
                <input
                  ref={passwordRef}
                  id={passwordId}
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  autoComplete={isRegister ? 'new-password' : 'current-password'}
                  aria-describedby={isRegister ? passwordRulesId : undefined}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errorMsg) setErrorMsg('');
                  }}
                  placeholder="Enter your password"
                  className="w-full min-h-[48px] rounded-xl bg-slate-900/80 border border-slate-700/80 pl-4 pr-12 text-base text-white placeholder:text-slate-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-pressed={showPassword}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-lg text-slate-400 hover:text-white transition"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-violet-600 via-blue-600 to-cyan-500 hover:brightness-110 disabled:opacity-60 shadow-lg shadow-blue-600/25 transition"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {isRegister ? 'Creating account...' : 'Signing in...'}
                </>
              ) : (
                <>
                  {isRegister ? 'Create Account' : 'Sign In'}
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-400">
            {isRegister ? 'Already have an account? ' : "Don't have an account yet? "}
            <Link
              to={isRegister ? '/login' : '/register'}
              className="font-semibold text-cyan-300 hover:text-cyan-200 underline-offset-4 hover:underline"
            >
              {isRegister ? 'Sign in' : 'Create one'}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
