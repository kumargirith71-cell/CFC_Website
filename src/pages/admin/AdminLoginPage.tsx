import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { ApiError } from '@/lib/api';

export default function AdminLoginPage() {
  const { login, isAuthenticated, isLoading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from || '/admin/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      navigate(from, { replace: true });
    }
  }, [isAuthenticated, isLoading, navigate, from]);

  const validate = () => {
    const next: { email?: string; password?: string } = {};
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      next.email = 'Email address is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      next.email = 'Enter a valid email address.';
    }
    if (!password) {
      next.password = 'Password is required.';
    } else if (password.length < 4) {
      next.password = 'Password must be at least 4 characters.';
    }
    setFieldErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!validate()) return;

    setSubmitting(true);
    try {
      await login(email.trim(), password);
      navigate(from, { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 401 || err.status === 403) {
          setError('Invalid email or password. Please verify your admin credentials.');
        } else {
          setError(err.message);
        }
      } else {
        setError('Unable to reach the server. Please verify the backend API is running.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-screen grid-cols-1 bg-[#F5F5F5] lg:grid-cols-12">
      {/* Left signature orange brand panel */}
      <div
        className="relative flex flex-col justify-between overflow-hidden px-8 py-10 text-white lg:col-span-6 lg:px-14 lg:py-14"
        style={{
          background: 'linear-gradient(135deg, #FF5A1F 0%, #E94B0B 68%, #c93b06 100%)',
        }}
      >
        {/* Subtle geometric rings */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-32 -top-32 h-[420px] w-[420px] rounded-full border border-white/15"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-44 -left-28 h-[520px] w-[520px] rounded-full border border-white/10 bg-black/5"
        />

        <div className="relative z-10 flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-white backdrop-blur-md transition hover:bg-white/25"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Portfolio
          </Link>
          <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-white/75">
            CMS v1.0
          </span>
        </div>

        <div className="relative z-10 my-12 lg:my-0">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-[#111111]/20 px-3 py-1 text-xs font-medium backdrop-blur-sm">
            <ShieldCheck className="h-3.5 w-3.5" />
            JWT Secured Admin Workspace
          </div>
          <h1 className="font-display text-6xl font-black uppercase leading-[0.88] tracking-tight sm:text-7xl lg:text-8xl">
            Manage
            <br />
            Create
            <br />
            Publish
          </h1>
          <p className="mt-6 max-w-md text-sm leading-relaxed text-white/90 sm:text-base">
            Update projects, skills, experience, resume PDF versions, contact enquiries, website
            settings, and your live interactive 3D hero character from one control plane.
          </p>
        </div>

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 border-t border-white/20 pt-6 text-xs text-white/80">
          <span className="font-semibold tracking-wide">Girith Kumar · Portfolio CMS</span>
          <span className="font-mono uppercase tracking-widest">Spring Boot + React</span>
        </div>
      </div>

      {/* Right clean login card */}
      <div className="flex items-center justify-center px-6 py-12 lg:col-span-6 lg:px-14">
        <div className="w-full max-w-md">
          <div className="rounded-3xl border border-neutral-200/80 bg-white p-8 shadow-card sm:p-10">
            <div className="mb-8">
              <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#111111] text-white shadow-sm">
                <Lock className="h-5 w-5 text-[#FF5A1F]" />
              </div>
              <h2 className="text-2xl font-bold tracking-tight text-[#171717]">Admin Sign In</h2>
              <p className="mt-1.5 text-sm text-neutral-500">
                Sign in with your administrator credentials to manage live portfolio content.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div>
                <label
                  htmlFor="admin-email"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-neutral-600"
                >
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                  <input
                    id="admin-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: undefined }));
                    }}
                    placeholder="admin@example.com"
                    className="w-full rounded-xl border border-neutral-200 bg-white py-3 pl-10 pr-4 text-sm text-[#171717] placeholder:text-neutral-400 transition focus:border-[#FF5A1F] focus:outline-none focus:ring-2 focus:ring-[#FF5A1F]/15"
                  />
                </div>
                {fieldErrors.email && (
                  <p className="mt-1 text-xs font-medium text-red-600">{fieldErrors.email}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="admin-password"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-neutral-600"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                  <input
                    id="admin-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (fieldErrors.password) {
                        setFieldErrors((p) => ({ ...p, password: undefined }));
                      }
                    }}
                    placeholder="Enter your password"
                    className="w-full rounded-xl border border-neutral-200 bg-white py-3 pl-10 pr-11 text-sm text-[#171717] placeholder:text-neutral-400 transition focus:border-[#FF5A1F] focus:outline-none focus:ring-2 focus:ring-[#FF5A1F]/15"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-neutral-400 transition hover:bg-neutral-100 hover:text-neutral-700"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {fieldErrors.password && (
                  <p className="mt-1 text-xs font-medium text-red-600">{fieldErrors.password}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF5A1F] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#E94B0B] focus:outline-none focus:ring-2 focus:ring-[#FF5A1F]/40 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Signing in...
                  </>
                ) : (
                  <>
                    Sign In to Dashboard
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>
          </div>

          <p className="mt-5 text-center text-xs text-neutral-500">
            Protected by BCrypt password hashing & stateless JWT bearer authentication.
          </p>
        </div>
      </div>
    </div>
  );
}
