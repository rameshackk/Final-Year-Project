import { useEffect } from 'react';
import { Command } from 'cmdk';
import { AnimatePresence, motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { BookOpen, CornerDownLeft, LogOut, Plus, Search } from 'lucide-react';
import { skillsApi } from '../../features/skills/skillsApi.js';
import { useAuth } from '../../features/auth/useAuth.js';
import { Role } from '@skillswap/shared-types';
import { PAGES } from './pageMeta.js';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const itemCls =
  'flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] text-ink outline-none transition-colors data-[selected=true]:bg-accent-50 data-[selected=true]:text-accent-900';

export function CommandPalette({ open, onOpenChange }: Props) {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { data: skills = [] } = useQuery({ queryKey: ['skills', 'all'], queryFn: skillsApi.getAllSkills, enabled: open, staleTime: 300_000 });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onOpenChange(!open);
      }
      if (e.key === 'Escape' && open) onOpenChange(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onOpenChange]);

  const go = (to: string) => {
    onOpenChange(false);
    navigate(to);
  };

  const pages = Object.entries(PAGES).filter(
    ([path, m]) => path !== '/room' && (m.key !== 'admin' || user?.role === Role.ADMIN),
  );

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[70] flex items-start justify-center bg-rail/40 px-4 pt-[12vh] backdrop-blur-md"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onMouseDown={(e) => e.target === e.currentTarget && onOpenChange(false)}
        >
          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            className="w-full max-w-[600px] overflow-hidden rounded-2xl border border-white/40 bg-white shadow-overlay"
          >
            <Command label="Search SkillSwap" loop filter={(value, search) => (value.toLowerCase().includes(search.toLowerCase().trim()) ? 1 : 0)}>
              <div className="flex items-center gap-3 border-b border-slate-border px-4">
                <Search className="h-5 w-5 text-slate" />
                <Command.Input
                  autoFocus
                  placeholder="Go to a page or search a skill…"
                  className="h-14 flex-1 bg-transparent text-[16px] text-ink outline-none placeholder:text-slate-light"
                />
                <kbd className="rounded-md border border-slate-border px-1.5 py-0.5 text-[11px] font-medium text-slate">Esc</kbd>
              </div>
              <Command.List className="max-h-[56vh] overflow-y-auto p-2">
                <Command.Empty className="px-3 py-8 text-center text-sm text-slate">Nothing matches that. Try a skill name.</Command.Empty>

                <Command.Group heading="Pages" className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:pt-2 [&_[cmdk-group-heading]]:text-[12px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:text-slate">
                  {pages.map(([path, m]) => {
                    const Icon = m.icon;
                    return (
                      <Command.Item key={path} value={`${m.title} ${m.subtitle}`} onSelect={() => go(path)} className={itemCls}>
                        <span className="grid h-8 w-8 place-items-center rounded-lg text-white" style={{ backgroundColor: m.swatch }}>
                          <Icon className="h-4 w-4" />
                        </span>
                        <span className="flex-1">{m.title}</span>
                        <CornerDownLeft className="h-3.5 w-3.5 text-slate-light" />
                      </Command.Item>
                    );
                  })}
                </Command.Group>

                <Command.Group heading="Actions" className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:text-[12px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:text-slate">
                  <Command.Item value="offer teach a new skill" onSelect={() => go('/dashboard?new=1')} className={itemCls}>
                    <span className="grid h-8 w-8 place-items-center rounded-lg bg-paper-subtle text-ink">
                      <Plus className="h-4 w-4" />
                    </span>
                    Offer a skill to teach
                  </Command.Item>
                  <Command.Item
                    value="sign out log out"
                    onSelect={() => {
                      onOpenChange(false);
                      logout();
                    }}
                    className={itemCls}
                  >
                    <span className="grid h-8 w-8 place-items-center rounded-lg bg-paper-subtle text-ink">
                      <LogOut className="h-4 w-4" />
                    </span>
                    Sign out
                  </Command.Item>
                </Command.Group>

                {skills.length > 0 && (
                  <Command.Group heading="Find a teacher for…" className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:text-[12px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:text-slate">
                    {skills.map((s) => (
                      <Command.Item
                        key={s.id}
                        value={`skill ${s.name} ${s.category}`}
                        onSelect={() => go(`/match?q=${encodeURIComponent(s.name)}`)}
                        className={itemCls}
                      >
                        <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#3B82F6]/10 text-[#2563EB]">
                          <BookOpen className="h-4 w-4" />
                        </span>
                        <span className="flex-1">{s.name}</span>
                        <span className="text-[12px] text-slate">{s.category}</span>
                      </Command.Item>
                    ))}
                  </Command.Group>
                )}
              </Command.List>
              <div className="flex items-center gap-4 border-t border-slate-border bg-paper px-4 py-2.5 text-[12px] text-slate">
                <span>
                  <kbd className="font-sans font-semibold">↑ ↓</kbd> to move
                </span>
                <span>
                  <kbd className="font-sans font-semibold">Enter</kbd> to open
                </span>
                <span className="ml-auto">
                  <kbd className="font-sans font-semibold">Ctrl K</kbd> anywhere
                </span>
              </div>
            </Command>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
