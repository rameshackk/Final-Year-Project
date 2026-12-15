import { ReactNode, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import * as Tooltip from '@radix-ui/react-tooltip';
import { Sidebar } from './Sidebar.js';
import { TopBar } from './TopBar.js';
import { CommandPalette } from './CommandPalette.js';
import { NotificationToastContainer } from '../notifications/NotificationToast.js';
import { pageFor } from './pageMeta.js';

interface AppShellProps {
  children: ReactNode;
  title?: string;
  /** Page-level actions, shown in the page's colour band. */
  actions?: ReactNode;
}

const COLLAPSE_KEY = 'skillswap.rail.collapsed';

export function AppShell({ children, title, actions }: AppShellProps) {
  const { pathname } = useLocation();
  const meta = pageFor(pathname);
  const [navOpen, setNavOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(COLLAPSE_KEY) === '1');

  // The page's hue drives every accent token (see styles/accents.css).
  useEffect(() => {
    document.documentElement.dataset.page = meta?.key ?? 'dashboard';
  }, [meta?.key]);

  useEffect(() => setNavOpen(false), [pathname]);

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

        <div className="flex h-screen min-w-0 flex-1 flex-col overflow-y-auto">
          <TopBar title={title} meta={meta} actions={actions} onMenu={() => setNavOpen(true)} onSearch={() => setPaletteOpen(true)} />
          <motion.main
            key={pathname}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="stagger mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8"
          >
            {children}
          </motion.main>
        </div>

        <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
        <NotificationToastContainer />
      </div>
    </Tooltip.Provider>
  );
}
