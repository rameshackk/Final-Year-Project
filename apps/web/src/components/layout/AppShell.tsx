import { ReactNode, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar.js';
import { TopBar } from './TopBar.js';
import { NotificationToastContainer } from '../notifications/NotificationToast.js';
import { pageFor } from './pageMeta.js';

interface AppShellProps {
  children: ReactNode;
  title?: string;
  /** Page-level actions, shown in the page's colour band. */
  actions?: ReactNode;
}

export function AppShell({ children, title, actions }: AppShellProps) {
  const { pathname } = useLocation();
  const meta = pageFor(pathname);
  const [navOpen, setNavOpen] = useState(false);

  // The page's hue drives every accent token (see styles/accents.css).
  useEffect(() => {
    document.documentElement.dataset.page = meta?.key ?? 'dashboard';
  }, [meta?.key]);

  useEffect(() => setNavOpen(false), [pathname]);

  return (
    <div className="flex h-screen w-full overflow-hidden bg-paper text-ink antialiased">
      <Sidebar open={navOpen} onClose={() => setNavOpen(false)} />

      <div className="flex h-screen min-w-0 flex-1 flex-col overflow-y-auto">
        <TopBar title={title} meta={meta} actions={actions} onMenu={() => setNavOpen(true)} />
        <main key={pathname} className="page-enter mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>

      <NotificationToastContainer />
    </div>
  );
}
