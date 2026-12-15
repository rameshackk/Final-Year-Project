import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useAuth } from '../../features/auth/useAuth.js';
import { BrandMark } from '../../components/layout/BrandMark.js';
import {
  introSpans,
  restSpans,
  rowOffsets,
  spansToPath,
  swapSpans,
  type Side,
} from '../../components/auth/waveSwap.js';

type Mode = 'login' | 'register';
const sideOf = (m: Mode): Side => (m === 'login' ? 'left' : 'right');

const INTRO_MS = 1150;
const SWAP_MS = 1250;
const FADE_MS = 200;

const DEMO_ACCOUNTS = [
  { who: 'Alice', email: 'alice@skillswap.dev', password: 'Password123!' },
  { who: 'Bob', email: 'bob@skillswap.dev', password: 'Password123!' },
  { who: 'Admin', email: 'admin@skillswap.dev', password: 'Admin1234!' },
];

const field =
  'w-full rounded-xl border border-white/15 bg-white/[0.07] px-3.5 py-2.5 text-[15px] text-white placeholder:text-white/35 transition-[border-color,background-color,box-shadow] focus:border-white/60 focus:bg-white/[0.1] focus:outline-none focus:ring-4 focus:ring-white/15';
const label = 'mb-1.5 block text-[13px] font-semibold text-white/80';

function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

/** One screen for sign in and sign up, so the panel can travel between them. */
export function AuthScreen() {
  const { pathname } = useLocation();
  const mode: Mode = pathname.startsWith('/register') ? 'register' : 'login';

  // Which form is on screen, and whether its content is faded in.
  const [shown, setShown] = useState<Mode>(mode);
  const [contentIn, setContentIn] = useState(false);
  const [cardIn, setCardIn] = useState(false);

  const pathRef = useRef<SVGPathElement>(null);
  const pathRef2 = useRef<SVGPathElement>(null);
  const rafRef = useRef<number>();
  const timers = useRef<number[]>([]);
  const firstRun = useRef(true);
  const shownRef = useRef<Mode>(mode);

  const draw = ([a, b]: [string, string]) => {
    pathRef.current?.setAttribute('d', a);
    pathRef2.current?.setAttribute('d', b);
  };

  const run = (ms: number, frame: (t: number) => void, done: () => void) => {
    cancelAnimationFrame(rafRef.current!);
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / ms);
      frame(t);
      if (t < 1) rafRef.current = requestAnimationFrame(tick);
      else done();
    };
    rafRef.current = requestAnimationFrame(tick);
  };

  const later = (ms: number, fn: () => void) => {
    timers.current.push(window.setTimeout(fn, ms));
  };

  useEffect(() => {
    document.documentElement.dataset.page = 'auth';
  }, []);

  const stopAll = () => {
    cancelAnimationFrame(rafRef.current!);
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };

  useLayoutEffect(() => {
    const reduced = prefersReducedMotion();

    // Opening: the card fades up, then the full panel peels back to its edge.
    if (firstRun.current) {
      const side = sideOf(mode);
      shownRef.current = mode;
      setShown(mode);
      if (reduced) {
        firstRun.current = false;
        draw(spansToPath(restSpans(side)));
        setCardIn(true);
        setContentIn(true);
        return;
      }
      const offsets = rowOffsets();
      draw(spansToPath(introSpans(side, 0, offsets)));
      requestAnimationFrame(() => setCardIn(true));
      later(380, () =>
        run(
          INTRO_MS,
          (t) => {
            draw(spansToPath(introSpans(side, t, offsets)));
            if (t > 0.62) setContentIn(true);
          },
          () => {
            firstRun.current = false;
            draw(spansToPath(restSpans(side)));
          }
        )
      );
      // If the effect is torn down mid-intro (React dev double-run), start over next time.
      return stopAll;
    }

    if (mode === shownRef.current) return;
    const from = sideOf(shownRef.current);
    shownRef.current = mode;

    if (reduced) {
      draw(spansToPath(restSpans(sideOf(mode))));
      setShown(mode);
      return;
    }

    // Switching: content fades, the panel drains row by row and refills on the other side.
    stopAll();
    setContentIn(false);
    const offsets = rowOffsets();
    later(FADE_MS, () => {
      setShown(mode);
      run(
        SWAP_MS,
        (t) => {
          draw(spansToPath(swapSpans(from, t, offsets)));
          if (t > 0.8) setContentIn(true);
        },
        () => draw(spansToPath(restSpans(sideOf(mode))))
      );
    });
    return () => {
      stopAll();
      setShown(shownRef.current);
      draw(spansToPath(restSpans(sideOf(shownRef.current))));
      setContentIn(true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  const panelSide = sideOf(shown);

  return (
    <div className="auth-stage relative flex min-h-screen items-center justify-center overflow-hidden bg-[#0B2E24] p-4 sm:p-8">
      <Backdrop />

      <div
        className={`relative w-full max-w-[1120px] overflow-hidden rounded-[30px] bg-[#14594B] shadow-[0_40px_120px_-30px_rgba(0,0,0,.6)] ring-1 ring-white/10 transition-[opacity,transform] duration-700 ease-[cubic-bezier(.16,1,.3,1)] lg:h-[660px] ${
          cardIn ? 'translate-y-0 scale-100 opacity-100' : 'translate-y-4 scale-[0.97] opacity-0'
        }`}
      >
        {/* The travelling light panel (desktop). */}
        <div className="pointer-events-none absolute inset-3 hidden overflow-hidden rounded-[22px] lg:block">
          <svg viewBox="0 0 1000 1000" preserveAspectRatio="none" className="h-full w-full" aria-hidden="true">
            <path ref={pathRef} fill="#F3F8F4" />
            <path ref={pathRef2} fill="#F3F8F4" />
          </svg>
        </div>

        {/* Illustration side */}
        <aside
          className={`absolute inset-y-3 hidden w-[calc(50%-12px)] flex-col px-10 py-8 transition-opacity duration-300 lg:flex ${
            panelSide === 'left' ? 'left-3 items-start' : 'right-3 items-end'
          } ${contentIn ? 'opacity-100' : 'opacity-0'}`}
          aria-hidden={!contentIn}
        >
          <div className={`flex items-center gap-3 ${panelSide === 'right' ? 'flex-row-reverse text-right' : ''}`}>
            <BrandMark className="h-11 w-11" />
            <div>
              <div className="font-display text-xl font-bold leading-none tracking-tight text-[#0B2E24]">SkillSwap</div>
              <div className="mt-1 text-[12px] text-[#4E6B60]">Peer skill exchange</div>
            </div>
          </div>

          <div className={`flex flex-1 items-center ${panelSide === 'left' ? 'pr-16' : 'pl-16'} w-full justify-center`}>
            <SwapGlobe key={shown} />
          </div>

          <p className={`text-[12.5px] leading-snug text-[#4E6B60] ${panelSide === 'right' ? 'text-right' : ''}`}>
            Teach an hour, earn a credit.
            <br />
            Spend it learning from anyone on campus.
          </p>
        </aside>

        {/* Form side */}
        <section
          className={`relative flex min-h-[600px] w-full flex-col justify-center px-6 py-10 text-white transition-[opacity,transform] duration-300 sm:px-12 lg:absolute lg:inset-y-0 lg:w-1/2 lg:px-16 ${
            panelSide === 'left' ? 'lg:right-0' : 'lg:left-0'
          } ${contentIn ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'}`}
        >
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <BrandMark className="h-10 w-10" />
            <span className="font-display text-xl font-bold tracking-tight">SkillSwap</span>
          </div>
          <div className="mx-auto w-full max-w-[380px]">
            {shown === 'login' ? <LoginForm /> : <RegisterForm />}
          </div>
        </section>
      </div>
    </div>
  );
}

function Backdrop() {
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden="true">
      <div className="auth-blob absolute -left-24 top-[12%] h-72 w-72 rounded-full bg-[#2F8F6A] blur-3xl" />
      <div className="auth-blob absolute -right-16 bottom-[8%] h-80 w-80 rounded-full bg-[#3FA37A]/70 blur-3xl [animation-delay:-6s]" />
      <div className="auth-blob absolute left-[45%] top-[-10%] h-56 w-56 rounded-full bg-[#B9DCBF]/15 blur-3xl [animation-delay:-11s]" />
    </div>
  );
}

/** Our logo in a soft globe, with the skills people trade orbiting it and a credit coin. */
function SwapGlobe() {
  const chips = [
    { text: 'Python', bg: '#E6F4EA', fg: '#1F7A5C' },
    { text: 'Guitar', bg: '#E6F4EA', fg: '#1F7A5C' },
    { text: 'Figma', bg: '#E6F4EA', fg: '#1F7A5C' },
    { text: 'Spanish', bg: '#E6F4EA', fg: '#1F7A5C' },
  ];
  return (
    <div className="globe-in relative aspect-square w-full max-w-[340px]">
      <div className="absolute inset-0 rounded-full bg-[radial-gradient(circle_at_50%_40%,#FFFFFF_0%,#E3F1E7_58%,#CFE7D6_100%)] shadow-[inset_0_-18px_40px_rgba(31,122,92,.12)]" />
      <div className="absolute inset-[13%] rounded-full border border-dashed border-[#2F8F6A]/20" />
      <div className="absolute inset-[30%] rounded-full bg-white/70 shadow-[0_18px_40px_-18px_rgba(59,47,201,.45)]" />

      <div className="logo-float absolute inset-0 grid place-items-center">
        <BrandMark className="h-[26%] w-[26%] drop-shadow-[0_14px_18px_rgba(23,19,77,.25)]" />
      </div>

      <div className="orbit absolute inset-[13%]">
        {chips.map((c, i) => {
          const deg = i * 90 + 25;
          return (
            <div key={c.text} className="absolute inset-0" style={{ transform: `rotate(${deg}deg)` }}>
              <div className="absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1/2">
                <div style={{ transform: `rotate(${-deg}deg)` }}>
                  <span
                    className="counter-orbit block whitespace-nowrap rounded-full px-3 py-1.5 text-[12.5px] font-semibold shadow-[0_8px_18px_-8px_rgba(23,19,77,.35)]"
                    style={{ background: c.bg, color: c.fg }}
                  >
                    {c.text}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <span className="coin-hop absolute bottom-[5%] right-[7%] grid h-11 w-11 place-items-center rounded-full bg-[#2F8F6A] font-display text-base font-extrabold text-white shadow-[0_10px_20px_-8px_rgba(11,46,36,.5)] ring-4 ring-white">
        1
      </span>
    </div>
  );
}

function ErrorNote({ error, fallback }: { error: unknown; fallback: string }) {
  if (!error) return null;
  return (
    <div role="alert" className="mb-5 rounded-xl border border-[#FCA5A5]/30 bg-[#7F1D1D]/30 p-3 text-sm text-[#FECACA]">
      {(error as any).response?.data?.error || fallback}
    </div>
  );
}

function LoginForm() {
  const { login, isLoading, loginError } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await login({ email, password });
    } catch {
      /* shown via loginError */
    }
  };

  return (
    <>
      <h1 className="font-display text-[40px] font-bold leading-none tracking-[-0.03em]">Sign in</h1>
      <p className="mt-3 text-[15px] text-white/65">Find a teacher, or pick up where you left off.</p>

      <form onSubmit={submit} className="mt-8 space-y-4">
        <ErrorNote error={loginError} fallback="That email and password did not match. Check them and try again." />
        <div>
          <label htmlFor="email" className={label}>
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
            className={field}
          />
        </div>
        <div>
          <label htmlFor="password" className={label}>
            Password
          </label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Your password"
            className={field}
          />
        </div>
        <button type="submit" disabled={isLoading} className="auth-cta">
          {isLoading ? 'Signing in…' : 'Sign in'}
          {!isLoading && <ArrowRight className="h-4 w-4" />}
        </button>
      </form>

      <p className="mt-5 text-center text-sm text-white/65">
        New here?{' '}
        <Link to="/register" className="font-semibold text-white underline decoration-white/40 underline-offset-4 hover:underline">
          Create an account
        </Link>
      </p>

      <div className="mt-8 border-t border-white/10 pt-5">
        <p className="text-[13px] text-white/55">Trying the demo? Tap an account to fill it in.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {DEMO_ACCOUNTS.map((a) => (
            <button
              key={a.email}
              type="button"
              onClick={() => {
                setEmail(a.email);
                setPassword(a.password);
              }}
              className="rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-1.5 text-[13px] font-semibold text-white/85 transition-colors hover:border-white/50 hover:bg-white/10"
            >
              {a.who}
            </button>
          ))}
        </div>
      </div>
    </>
  );
}

function RegisterForm() {
  const { register, isLoading, registerError } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [timezone, setTimezone] = useState('Asia/Kolkata');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await register({ name, email, password, timezone });
    } catch {
      /* shown via registerError */
    }
  };

  return (
    <>
      <h1 className="font-display text-[40px] font-bold leading-none tracking-[-0.03em]">Create account</h1>
      <p className="mt-3 text-[15px] text-white/65">
        You start with <strong className="text-white underline decoration-white/40">5 free credits</strong>, enough for your first sessions.
      </p>

      <form onSubmit={submit} className="mt-7 space-y-4">
        <ErrorNote error={registerError} fallback="We could not create the account. Check the details and try again." />
        <div>
          <label htmlFor="name" className={label}>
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
            className={field}
          />
        </div>
        <div>
          <label htmlFor="remail" className={label}>
            College email
          </label>
          <input
            id="remail"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="ramesh@college.edu"
            className={field}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="rpassword" className={label}>
              Password
            </label>
            <input
              id="rpassword"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="8+ characters"
              className={field}
            />
          </div>
          <div>
            <label htmlFor="tz" className={label}>
              Time zone
            </label>
            <select
              id="tz"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className={`${field} [&>option]:text-[#0B2E24]`}
            >
              <option value="Asia/Kolkata">India (IST)</option>
              <option value="Asia/Singapore">Singapore (SGT)</option>
              <option value="Europe/London">London (GMT)</option>
              <option value="America/New_York">New York (EST)</option>
              <option value="UTC">UTC</option>
            </select>
          </div>
        </div>
        <button type="submit" disabled={isLoading} className="auth-cta">
          {isLoading ? 'Creating your account…' : 'Create account'}
          {!isLoading && <ArrowRight className="h-4 w-4" />}
        </button>
      </form>

      <p className="mt-5 text-center text-sm text-white/65">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-white underline decoration-white/40 underline-offset-4 hover:underline">
          Sign in
        </Link>
      </p>
    </>
  );
}
