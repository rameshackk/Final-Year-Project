import {
  CalendarCheck,
  LayoutGrid,
  MessagesSquare,
  Search,
  ShieldCheck,
  Settings,
  Wallet,
  Gavel,
  ClipboardCheck,
  Gauge,
  Video,
  type LucideIcon,
} from 'lucide-react';

/** Each page owns a hue. `key` matches a [data-page] block in styles/accents.css. */
export interface PageMeta {
  key: string;
  title: string;
  subtitle: string;
  /** Static swatch for nav items, so every item shows its own page colour. */
  swatch: string;
  icon: LucideIcon;
}

export const PAGES: Record<string, PageMeta> = {
  '/match': {
    key: 'match',
    title: 'Find a teacher',
    subtitle: 'Describe what you want to learn. We match by meaning, then keep only teachers you can actually book.',
    swatch: '#3B82F6',
    icon: Search,
  },
  '/dashboard': {
    key: 'dashboard',
    title: 'Your skills',
    subtitle: 'What you teach, what you want to learn, and when you are free.',
    swatch: '#8B5CF6',
    icon: LayoutGrid,
  },
  '/sessions': {
    key: 'sessions',
    title: 'Sessions',
    subtitle: 'Requests, upcoming swaps and sessions waiting for your confirmation.',
    swatch: '#14B8A6',
    icon: CalendarCheck,
  },
  '/wallet': {
    key: 'wallet',
    title: 'Credit wallet',
    subtitle: 'One hour taught earns one credit. Every movement is recorded in your ledger.',
    swatch: '#F97316',
    icon: Wallet,
  },
  '/trust': {
    key: 'trust',
    title: 'Trust & verification',
    subtitle: 'Prove a skill with a quiz or a certificate. Your trust score grows with every confirmed session.',
    swatch: '#10B981',
    icon: ShieldCheck,
  },
  '/doubts': {
    key: 'doubts',
    title: 'Doubt center',
    subtitle: 'Ask the AI tutor first. If it cannot settle it, a verified peer can.',
    swatch: '#EC4899',
    icon: MessagesSquare,
  },
  '/settings': {
    key: 'settings',
    title: 'Profile settings',
    subtitle: 'Your public profile, time zone and weekly availability.',
    swatch: '#0EA5E9',
    icon: Settings,
  },
  '/admin': {
    key: 'admin',
    title: 'Admin console',
    subtitle: 'Platform health, fairness of exposure, and the economy at a glance.',
    swatch: '#F43F5E',
    icon: Gauge,
  },
  '/admin/verifications': {
    key: 'admin',
    title: 'Verification queue',
    subtitle: 'Certificates waiting for a decision.',
    swatch: '#F43F5E',
    icon: ClipboardCheck,
  },
  '/admin/disputes': {
    key: 'admin',
    title: 'Disputes',
    subtitle: 'Sessions where the two sides disagree about what happened.',
    swatch: '#F43F5E',
    icon: Gavel,
  },
  '/room': {
    key: 'room',
    title: 'Live session',
    subtitle: 'Shared notes, peer chat and the AI tutor for this session.',
    swatch: '#14B8A6',
    icon: Video,
  },
};

export function pageFor(pathname: string): PageMeta | undefined {
  if (/^\/sessions\/[^/]+\/room/.test(pathname)) return PAGES['/room'];
  if (PAGES[pathname]) return PAGES[pathname];
  const hit = Object.keys(PAGES)
    .filter((p) => pathname.startsWith(p + '/'))
    .sort((a, b) => b.length - a.length)[0];
  return hit ? PAGES[hit] : undefined;
}
