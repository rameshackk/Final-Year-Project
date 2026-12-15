import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useAuth } from '../../features/auth/useAuth.js';
import { AuthLayout, authInput, authLabel } from './AuthLayout.js';

export function Register() {
  const { register, isLoading, registerError } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [timezone, setTimezone] = useState('Asia/Kolkata');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await register({ name, email, password, timezone });
  };

  return (
    <AuthLayout
      title="Create your account"
      intro={
        <>
          You start with <strong className="text-ink">5 free credits</strong>, enough for your first few sessions.
        </>
      }
    >
      {registerError && (
        <div role="alert" className="mb-5 rounded-xl border border-alert/20 bg-alert-light p-3.5 text-sm text-alert">
          {(registerError as any).response?.data?.error || 'We could not create the account. Check the details and try again.'}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label htmlFor="name" className={authLabel}>
            Full name
          </label>
          <input
            id="name"
            type="text"
            autoComplete="name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ramesh Varma"
            className={authInput}
          />
        </div>

        <div>
          <label htmlFor="email" className={authLabel}>
            College email
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="ramesh@college.edu"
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
            autoComplete="new-password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={authInput}
          />
          <p className="mt-1.5 text-[13px] text-slate">At least 8 characters.</p>
        </div>

        <div>
          <label htmlFor="tz" className={authLabel}>
            Time zone
          </label>
          <select id="tz" value={timezone} onChange={(e) => setTimezone(e.target.value)} className={authInput}>
            <option value="Asia/Kolkata">India (IST)</option>
            <option value="Asia/Singapore">Singapore (SGT)</option>
            <option value="Europe/London">London (GMT)</option>
            <option value="America/New_York">New York (EST)</option>
            <option value="UTC">UTC</option>
          </select>
          <p className="mt-1.5 text-[13px] text-slate">Used to match you with teachers free at the same time.</p>
        </div>

        <button type="submit" disabled={isLoading} className="btn-primary w-full py-3 text-[15px]">
          {isLoading ? 'Creating your account…' : 'Create account'}
          {!isLoading && <ArrowRight className="h-4 w-4" />}
        </button>

        <p className="text-center text-sm text-slate">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-accent-700 underline-offset-4 hover:underline">
            Sign in
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
