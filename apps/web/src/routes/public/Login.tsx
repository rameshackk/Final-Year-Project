import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useAuth } from '../../features/auth/useAuth.js';
import { AuthLayout, authInput, authLabel } from './AuthLayout.js';

const DEMO_ACCOUNTS = [
  { who: 'Alice', role: 'Student teacher', email: 'alice@skillswap.dev', password: 'Password123!' },
  { who: 'Bob', role: 'Student teacher', email: 'bob@skillswap.dev', password: 'Password123!' },
  { who: 'Admin', role: 'Platform admin', email: 'admin@skillswap.dev', password: 'Admin1234!' },
];

export function Login() {
  const { login, isLoading, loginError } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await login({ email, password });
  };

  return (
    <AuthLayout
      title="Welcome back"
      intro="Sign in to find a teacher, or pick up where you left off."
      footer={
        <div>
          <p className="text-sm font-semibold text-ink">Trying the demo?</p>
          <p className="mt-0.5 text-[13px] text-slate">Tap an account to fill in its details.</p>
          <div className="mt-3 grid gap-2">
            {DEMO_ACCOUNTS.map((a) => (
              <button
                key={a.email}
                type="button"
                onClick={() => {
                  setEmail(a.email);
                  setPassword(a.password);
                }}
                className="flex items-center justify-between rounded-xl border border-slate-border bg-paper-pure px-3.5 py-2.5 text-left transition-colors hover:border-accent-300 hover:bg-accent-50"
              >
                <span>
                  <span className="block text-sm font-semibold text-ink">{a.who}</span>
                  <span className="block text-[13px] text-slate">{a.email}</span>
                </span>
                <span className="text-[13px] text-slate">{a.role}</span>
              </button>
            ))}
          </div>
        </div>
      }
    >
      {loginError && (
        <div role="alert" className="mb-5 rounded-xl border border-alert/20 bg-alert-light p-3.5 text-sm text-alert">
          {(loginError as any).response?.data?.error || 'That email and password did not match. Check them and try again.'}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label htmlFor="email" className={authLabel}>
            Email
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@college.edu"
            className={authInput}
          />
        </div>

        <div>
          <label htmlFor="password" className={authLabel}>
            Password
          </label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={authInput}
          />
        </div>

        <button type="submit" disabled={isLoading} className="btn-primary w-full py-3 text-[15px]">
          {isLoading ? 'Signing in…' : 'Sign in'}
          {!isLoading && <ArrowRight className="h-4 w-4" />}
        </button>

        <p className="text-center text-sm text-slate">
          New here?{' '}
          <Link to="/register" className="font-semibold text-accent-700 underline-offset-4 hover:underline">
            Create an account
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
