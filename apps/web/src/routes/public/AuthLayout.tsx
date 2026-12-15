import { ReactNode, useEffect } from 'react';
import { BrandMark } from '../../components/layout/BrandMark.js';

/** A sample swap, drawn the way it works: two students, one credit changing hands. */
function SwapDemo() {
  return (
    <figure className="relative w-full max-w-[440px]" aria-label="Example of a skill swap between two students">
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
        <div className="swap-card rounded-2xl bg-white p-4 text-ink shadow-overlay">
          <div className="flex items-center gap-2.5">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-[#F472B6] font-display text-base font-bold text-white">P</span>
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold">Priya</div>
              <div className="text-xs text-slate">3rd year, CSE</div>
            </div>
          </div>
          <div className="mt-3 rounded-lg bg-[#EEF2FF] px-2.5 py-1.5 text-xs">
            <span className="text-slate">Teaches </span>
            <strong className="text-[#3730A3]">Python</strong>
          </div>
        </div>

        <div className="relative flex h-24 w-20 flex-col items-center justify-center">
          <svg viewBox="0 0 80 96" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden="true">
            <path d="M8 34 C 30 14, 50 14, 72 34" fill="none" stroke="rgba(255,255,255,.55)" strokeWidth="2" strokeDasharray="3 5" />
            <path d="M72 62 C 50 82, 30 82, 8 62" fill="none" stroke="rgba(255,255,255,.55)" strokeWidth="2" strokeDasharray="3 5" />
          </svg>
          <span className="swap-coin grid h-8 w-8 place-items-center rounded-full bg-[#FACC15] font-display text-sm font-extrabold text-[#12142A] shadow-lift ring-4 ring-[#FACC15]/25">
            c
          </span>
        </div>

        <div className="swap-card rounded-2xl bg-white p-4 text-ink shadow-overlay [animation-delay:120ms]">
          <div className="flex items-center gap-2.5">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-[#34D399] font-display text-base font-bold text-[#064E3B]">A</span>
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold">Arjun</div>
              <div className="text-xs text-slate">2nd year, ECE</div>
            </div>
          </div>
          <div className="mt-3 rounded-lg bg-[#ECFDF5] px-2.5 py-1.5 text-xs">
            <span className="text-slate">Teaches </span>
            <strong className="text-[#065F46]">Guitar</strong>
          </div>
        </div>
      </div>
      <figcaption className="mt-5 flex items-center justify-center gap-2 text-[13px] text-white/70">
        <span className="h-1.5 w-1.5 rounded-full bg-[#FACC15]" />
        Sample swap · 1 hour of Python for 1 hour of guitar, 1 credit each way
      </figcaption>
    </figure>
  );
}

interface AuthLayoutProps {
  title: string;
  intro: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}

export function AuthLayout({ title, intro, children, footer }: AuthLayoutProps) {
  useEffect(() => {
    document.documentElement.dataset.page = 'auth';
  }, []);

  return (
    <div className="grid min-h-screen bg-paper lg:grid-cols-[1.05fr_1fr]">
      <section className="relative hidden overflow-hidden bg-[#3B2FC9] px-12 py-12 text-white lg:flex lg:flex-col">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.35]"
          style={{
            backgroundImage: 'radial-gradient(rgba(255,255,255,.28) 1px, transparent 1px)',
            backgroundSize: '22px 22px',
          }}
        />
        <div className="relative flex items-center gap-3">
          <BrandMark className="h-10 w-10" />
          <span className="font-display text-xl font-bold tracking-tight">SkillSwap</span>
        </div>

        <div className="relative mt-auto">
          <h2 className="[text-wrap:wrap] font-display text-[44px] font-bold leading-[0.98] tracking-[-0.035em] xl:text-[52px]">
            <span className="block">Teach what you know.</span>
            <span className="block text-[#FACC15]">Learn what you don't.</span>
          </h2>
          <p className="mt-5 max-w-[46ch] text-[17px] leading-relaxed text-white/80">
            Every hour you teach a classmate earns a credit. Spend it on an hour with anyone else on campus. No money,
            just skills.
          </p>
        </div>

        <div className="relative mb-auto mt-12 flex justify-center">
          <SwapDemo />
        </div>

        <ul className="relative mt-10 grid grid-cols-3 gap-6 border-t border-white/15 pt-6 text-[13px] text-white/75">
          <li>
            <strong className="block font-display text-lg text-white">Matched by meaning</strong>
            Say it in your own words.
          </li>
          <li>
            <strong className="block font-display text-lg text-white">Verified teachers</strong>
            Quiz or certificate first.
          </li>
          <li>
            <strong className="block font-display text-lg text-white">Fair for newcomers</strong>
            New teachers get seen too.
          </li>
        </ul>
      </section>

      <section className="flex flex-col justify-center px-5 py-10 sm:px-10">
        <div className="mx-auto w-full max-w-[400px]">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <BrandMark className="h-10 w-10" />
            <span className="font-display text-xl font-bold tracking-tight">SkillSwap</span>
          </div>
          <h1 className="font-display text-[34px] font-bold leading-tight text-ink">{title}</h1>
          <div className="mt-2 text-[15px] text-slate">{intro}</div>
          <div className="mt-8">{children}</div>
          {footer && <div className="mt-8 border-t border-slate-border pt-6">{footer}</div>}
        </div>
      </section>
    </div>
  );
}

export const authInput =
  'w-full rounded-input border border-slate-border bg-paper-pure px-3.5 py-2.5 text-[15px] text-ink placeholder:text-slate-light transition-[border-color,box-shadow] focus:border-accent-500 focus:outline-none focus:ring-4 focus:ring-accent-500/15';

export const authLabel = 'mb-1.5 block text-sm font-semibold text-ink';
