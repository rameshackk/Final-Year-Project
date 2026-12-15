import type { Config } from 'tailwindcss';

// Page accent: every page owns a hue (see src/styles/accents.css). `teal`, `emerald`
// and `exchange` all resolve to the current page's accent scale, so existing
// components re-colour per page without per-file changes.
const accent = (k: string) => `rgb(var(--a-${k}) / <alpha-value>)`;
const scale = Object.fromEntries(
  ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950'].map((k) => [k, accent(k)]),
);

const config: Config = {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        accent: scale,
        teal: scale,
        emerald: scale,
        // One brand colour: highlights that used amber now follow the accent too.
        amber: scale,
        ink: {
          DEFAULT: '#151728',
          muted: '#2E3148',
        },
        navy: '#0F2240',
        tealx: '#2BA59A',
        rail: {
          DEFAULT: '#12142A',
          raised: '#1C1F3B',
          line: 'rgba(255,255,255,0.08)',
        },
        paper: {
          DEFAULT: '#F5F7F6',
          pure: '#FFFFFF',
          subtle: '#ECEEF5',
        },
        slate: {
          DEFAULT: '#5A5F78',
          light: '#8A8FA8',
          border: 'rgba(40, 46, 90, 0.12)',
        },
        exchange: {
          DEFAULT: accent('600'),
          hover: accent('700'),
          light: accent('50'),
        },
        credit: {
          DEFAULT: accent('700'),
          hover: accent('800'),
          light: accent('50'),
        },
        alert: {
          DEFAULT: '#C2283A',
          hover: '#A11F2F',
          light: '#FDECEE',
        },
      },
      fontFamily: {
        sans: ['"Figtree Variable"', 'system-ui', 'sans-serif'],
        display: ['"Fraunces Variable"', 'Georgia', 'serif'],
      },
      borderRadius: {
        input: '10px',
        btn: '10px',
        card: '24px',
        table: '0px',
      },
      boxShadow: {
        '2xs': '0 1px 2px 0 rgba(21, 23, 40, 0.04)',
        xs: '0 1px 3px 0 rgba(21, 23, 40, 0.06), 0 1px 2px -1px rgba(21, 23, 40, 0.04)',
        sm: '0 2px 6px -1px rgba(21, 23, 40, 0.07), 0 1px 2px -1px rgba(21, 23, 40, 0.05)',
        lift: '0 12px 28px -12px rgba(21, 23, 40, 0.22), 0 2px 6px -2px rgba(21, 23, 40, 0.06)',
        overlay: '0 24px 48px -16px rgba(21, 23, 40, 0.35)',
      },
      fontSize: {
        xs: ['0.8125rem', { lineHeight: '1.2rem' }],
        sm: ['0.90625rem', { lineHeight: '1.4rem' }],
      },
      transitionTimingFunction: {
        out: 'cubic-bezier(0.16, 1, 0.3, 1)',
      },
    },
  },
  plugins: [],
};

export default config;
