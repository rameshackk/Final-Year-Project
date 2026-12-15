import { ReactNode, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import * as Tooltip from '@radix-ui/react-tooltip';
import { MessageCircle } from 'lucide-react';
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

export function AppShell({ children, title, subtitle, actions, header = true }: AppShellProps) {
  const { pathname } = useLocation();
  const meta = pageFor(pathname);
  const [navOpen, setNavOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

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

  return (
    <Tooltip.Provider>
      <div className="flex h-screen w-full flex-col overflow-hidden bg-paper text-ink antialiased">
        <TopBar onMenu={() => setNavOpen(true)} onSearch={() => setPaletteOpen(true)} />

        <div className="flex min-h-0 flex-1">
          <Sidebar open={navOpen} onClose={() => setNavOpen(false)} />

          <div className="min-w-0 flex-1 overflow-y-auto">
            <motion.main
              key={pathname}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="mx-auto w-full max-w-[1500px] px-4 pb-16 pt-7 sm:px-8 lg:pl-10 lg:pr-10"
            >
              {header && <PageHeader meta={meta} title={title} subtitle={subtitle} actions={actions} />}
              <div className="stagger">{children}</div>
            </motion.main>
          </div>
        </div>

        {!pathname.startsWith('/doubts') && (
          <Link
            to="/doubts"
            aria-label="Ask the AI tutor"
            title="Ask the AI tutor"
            className="chat-fab fixed bottom-6 right-6 z-40 grid h-16 w-16 place-items-center rounded-full bg-[#14594B] text-white shadow-[0_14px_30px_-10px_rgba(20,89,75,.8)] ring-4 ring-white transition-transform hover:scale-105"
          >
            <MessageCircle className="h-7 w-7" strokeWidth={1.8} />
          </Link>
        )}

        <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
        <NotificationToastContainer />
      </div>
    </Tooltip.Provider>
  );
}
