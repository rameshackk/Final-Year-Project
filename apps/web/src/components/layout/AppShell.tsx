import { ReactNode, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import * as Tooltip from '@radix-ui/react-tooltip';
import { Sidebar } from './Sidebar.js';
import { PageHeader, TopBar } from './TopBar.js';
import { CommandPalette } from './CommandPalette.js';
import { NotificationToastContainer } from '../notifications/NotificationToast.js';
import { pageFor } from './pageMeta.js';

interface AppShellProps {
  children: ReactNode;
  /** Used when the route has no entry in pageMeta. */
  title?: string;
  subtitle?: ReactNode;
  /** Page-level actions, shown beside the page title. */
  actions?: ReactNode;
  /** Set to false when the page renders its own header (e.g. the dashboard greeting). */
  header?: boolean;
}

const COLLAPSE_KEY = 'skillswap.rail.collapsed';

export function AppShell({ children, title, subtitle, actions, header = true }: AppShellProps) {
  const { pathname } = useLocation();
  const meta = pageFor(pathname);
  const [navOpen, setNavOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(COLLAPSE_KEY) === '1');
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.documentElement.dataset.page = meta?.key ?? 'dashboard';
  }, [meta?.key]);

  useEffect(() => setNavOpen(false), [pathname]);

  // Feed the cursor position to any .spotlight card under it.
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const el = (e.target as HTMLElement | null)?.closest?.('.spotlight') as HTMLElement | null;
      if (!el) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${e.clientX - r.left}px`);
      el.style.setProperty('--my', `${e.clientY - r.top}px`);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, []);

  const toggleCollapse = () =>
    setCollapsed((v) => {
      localStorage.setItem(COLLAPSE_KEY, v ? '0' : '1');
      return !v;
    });

  return (
    <Tooltip.Provider>
      <div className="flex h-screen w-full overflow-hidden bg-paper text-ink antialiased">
        <Sidebar
          open={navOpen}
          collapsed={collapsed}
          onClose={() => setNavOpen(false)}
          onToggleCollapse={toggleCollapse}
          onSearch={() => setPaletteOpen(true)}
        />

        <div ref={scrollRef} className="flex h-screen min-w-0 flex-1 flex-col overflow-y-auto">
          <TopBar meta={meta} scrollRef={scrollRef} onMenu={() => setNavOpen(true)} onSearch={() => setPaletteOpen(true)} />
          <motion.main
            key={pathname}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="mx-auto w-full max-w-7xl flex-1 px-4 pb-12 pt-6 sm:px-6 lg:px-8 lg:pt-8"
          >
            {header && <PageHeader meta={meta} title={title} subtitle={subtitle} actions={actions} />}
            <div className="stagger">{children}</div>
          </motion.main>
        </div>

        <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
        <NotificationToastContainer />
      </div>
    </Tooltip.Provider>
  );
}
