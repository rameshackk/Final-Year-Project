import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../features/auth/useAuth.js';
import { Sparkles } from 'lucide-react';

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
    <div className="min-h-screen bg-paper flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-btn bg-exchange text-white font-bold text-2xl shadow-sm mb-4">
          S
        </div>
        <h1 className="font-display font-bold text-2xl tracking-tight text-ink">
          Join SkillSwap Platform
        </h1>
        <p className="mt-2 text-xs text-slate">
          Get 5 welcome credits immediately upon registration.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="card-surface">
          {registerError && (
            <div className="mb-4 p-3 bg-alert-light text-alert rounded-btn text-xs font-medium border border-alert/20">
              {(registerError as any).response?.data?.error || 'Registration failed. Please check your information.'}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Full Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ramesh Varma"
                className="w-full px-3 py-2 text-sm bg-paper-pure border border-slate-border rounded-input text-ink placeholder:text-slate/50 focus:outline-none focus:ring-2 focus:ring-exchange focus:border-transparent transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Email address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ramesh@college.edu"
                className="w-full px-3 py-2 text-sm bg-paper-pure border border-slate-border rounded-input text-ink placeholder:text-slate/50 focus:outline-none focus:ring-2 focus:ring-exchange focus:border-transparent transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Password (min 8 characters)
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full px-3 py-2 text-sm bg-paper-pure border border-slate-border rounded-input text-ink placeholder:text-slate/50 focus:outline-none focus:ring-2 focus:ring-exchange focus:border-transparent transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Timezone
              </label>
              <select
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-paper-pure border border-slate-border rounded-input text-ink focus:outline-none focus:ring-2 focus:ring-exchange focus:border-transparent transition-all"
              >
                <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                <option value="UTC">UTC (Universal Time)</option>
                <option value="America/New_York">America/New_York (EST)</option>
                <option value="Europe/London">Europe/London (GMT)</option>
                <option value="Asia/Singapore">Asia/Singapore (SGT)</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full btn-primary flex items-center justify-center space-x-2 py-2.5 text-sm mt-2"
            >
              <span>{isLoading ? 'Creating account...' : 'Create Account & Claim 5 Credits'}</span>
              {!isLoading && <Sparkles className="w-4 h-4 text-amber-200" />}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-border text-center">
            <p className="text-xs text-slate">
              Already have an account?{' '}
              <Link to="/login" className="font-semibold text-exchange hover:underline">
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
