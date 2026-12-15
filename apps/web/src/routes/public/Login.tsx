import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../features/auth/useAuth.js';
import { ShieldCheck, ArrowRight } from 'lucide-react';

export function Login() {
  const { login, isLoading, loginError } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await login({ email, password });
  };

  return (
    <div className="min-h-screen bg-paper flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-btn bg-exchange text-white font-bold text-2xl shadow-sm mb-4">
          S
        </div>
        <h1 className="font-display font-bold text-2xl tracking-tight text-ink">
          Sign in to SkillSwap
        </h1>
        <p className="mt-2 text-xs text-slate">
          The peer-to-peer exchange backed by verified competence and transactional escrow.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="card-surface">
          {loginError && (
            <div className="mb-4 p-3 bg-alert-light text-alert rounded-btn text-xs font-medium border border-alert/20">
              {(loginError as any).response?.data?.error || 'Failed to sign in. Please check your credentials.'}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Email address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@university.edu"
                className="w-full px-3 py-2 text-sm bg-paper-pure border border-slate-border rounded-input text-ink placeholder:text-slate/50 focus:outline-none focus:ring-2 focus:ring-exchange focus:border-transparent transition-all"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-ink">
                  Password
                </label>
                <a href="#forgot" className="text-xs text-exchange hover:underline">
                  Forgot?
                </a>
              </div>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full px-3 py-2 text-sm bg-paper-pure border border-slate-border rounded-input text-ink placeholder:text-slate/50 focus:outline-none focus:ring-2 focus:ring-exchange focus:border-transparent transition-all"
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full btn-primary flex items-center justify-center space-x-2 py-2.5 text-sm"
            >
              <span>{isLoading ? 'Signing in...' : 'Sign in to account'}</span>
              {!isLoading && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-border text-center">
            <p className="text-xs text-slate">
              Don't have an account yet?{' '}
              <Link to="/register" className="font-semibold text-exchange hover:underline">
                Create an account
              </Link>
            </p>
          </div>

          {/* Quick Demo Credentials helper */}
          <div className="mt-6 p-3 bg-paper-subtle border border-slate-border rounded-btn text-[11px] text-slate space-y-1">
            <div className="font-semibold text-ink flex items-center space-x-1">
              <ShieldCheck className="w-3.5 h-3.5 text-exchange" />
              <span>Demo Test Accounts (Seeded)</span>
            </div>
            <div><strong>Teacher Alice:</strong> alice@skillswap.dev · Password123!</div>
            <div><strong>Teacher Bob:</strong> bob@skillswap.dev · Password123!</div>
            <div><strong>Admin:</strong> admin@skillswap.dev · Admin1234!</div>
          </div>
        </div>
      </div>
    </div>
  );
}
