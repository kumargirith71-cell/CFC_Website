import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import type { NavItemConfig, Profile, WebsiteSettings } from '@/types/portfolio';
import { cn, parseNavItems } from '@/lib/utils';
import { SocialLinks } from '@/components/ui/SocialLinks';

interface NavbarProps {
  profile?: Profile | null;
  settings?: WebsiteSettings | null;
  resumeUrl?: string | null;
}

export function HeroWhiteNav({
  navItems,
  onOpenDrawer,
}: {
  navItems: NavItemConfig[];
  onOpenDrawer: () => void;
}) {
  return (
    <div className="relative z-30 flex items-center justify-end gap-5 lg:gap-7">
      <nav aria-label="Primary navigation" className="hidden items-center gap-5 md:flex lg:gap-7">
        {navItems.slice(0, 5).map((item) => (
          <a
            key={item.href + item.label}
            href={item.href}
            className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/95 transition-colors hover:text-white lg:text-[#171717]/80 lg:hover:text-[var(--color-primary)]"
          >
            {item.label}
          </a>
        ))}
      </nav>
      <button
        type="button"
        onClick={onOpenDrawer}
        aria-label="Open navigation menu"
        className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F5F5F5] text-[#171717] transition-all hover:bg-[#111111] hover:text-white"
      >
        <Menu className="h-4 w-4" />
      </button>
    </div>
  );
}

export function StickyNavbar({ profile, settings, resumeUrl }: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const navItems = parseNavItems(settings?.navItems);
  const brandName = profile?.name || settings?.siteTitle?.split('—')[0]?.trim() || 'Portfolio';

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > Math.max(420, window.innerHeight * 0.62));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <>
      <AnimatePresence>
        {scrolled && (
          <motion.header
            initial={{ y: -80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -80, opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-x-0 top-4 z-40 px-4 sm:px-6"
          >
            <div className="mx-auto flex max-w-5xl items-center justify-between rounded-full border border-neutral-200/80 bg-white/92 px-5 py-2.5 shadow-card backdrop-blur-md">
              <a
                href="#top"
                className="flex items-center gap-2 text-sm font-bold tracking-tight text-[#111111]"
              >
                <span className="h-2.5 w-2.5 rounded-full bg-[var(--color-primary)]" />
                <span>{brandName}</span>
              </a>

              <nav
                aria-label="Sticky navigation"
                className="hidden items-center gap-6 md:flex"
              >
                {navItems.slice(0, 6).map((item) => (
                  <a
                    key={item.href + item.label}
                    href={item.href}
                    className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#171717]/75 transition-colors hover:text-[var(--color-primary)]"
                  >
                    {item.label}
                  </a>
                ))}
              </nav>

              <div className="flex items-center gap-2">
                {resumeUrl && (
                  <a
                    href={resumeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hidden items-center gap-1 rounded-full bg-[#111111] px-4 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-white transition hover:bg-[var(--color-primary)] sm:inline-flex"
                  >
                    Resume
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setDrawerOpen(true)}
                  aria-label="Open navigation drawer"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#F5F5F5] text-[#171717] transition hover:bg-[#111111] hover:text-white"
                >
                  <Menu className="h-4 w-4" />
                </button>
              </div>
            </div>
          </motion.header>
        )}
      </AnimatePresence>

      <MobileDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        navItems={navItems}
        profile={profile}
        settings={settings}
        resumeUrl={resumeUrl}
      />
    </>
  );
}

export function MobileDrawer({
  open,
  onClose,
  navItems,
  profile,
  settings,
  resumeUrl,
}: {
  open: boolean;
  onClose: () => void;
  navItems: NavItemConfig[];
  profile?: Profile | null;
  settings?: WebsiteSettings | null;
  resumeUrl?: string | null;
}) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    const prevFocused = document.activeElement as HTMLElement | null;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey, true);
      prevFocused?.focus?.();
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#111111]/60 backdrop-blur-sm"
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            className="absolute right-0 top-0 flex h-full w-full max-w-sm flex-col justify-between bg-[#111111] p-7 text-white shadow-2xl"
          >
            <div>
              <div className="flex items-center justify-between border-b border-white/10 pb-5">
                <div className="flex items-center gap-2.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[var(--color-primary)]" />
                  <span className="text-sm font-bold tracking-wide">
                    {profile?.name || 'Portfolio'}
                  </span>
                </div>
                <button
                  ref={closeButtonRef}
                  type="button"
                  onClick={onClose}
                  aria-label="Close navigation menu"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 text-white/80 transition hover:border-white hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <nav className="mt-8 flex flex-col gap-2">
                {navItems.map((item, idx) => (
                  <a
                    key={item.href + item.label}
                    href={item.href}
                    onClick={onClose}
                    className={cn(
                      'group flex items-center justify-between rounded-2xl px-4 py-3.5 transition hover:bg-white/10',
                    )}
                  >
                    <span className="font-display-condensed text-3xl uppercase tracking-wide text-white transition group-hover:text-[var(--color-primary)]">
                      {item.label}
                    </span>
                    <span className="font-mono text-xs text-white/40">
                      0{idx + 1}
                    </span>
                  </a>
                ))}
              </nav>

              {resumeUrl && (
                <a
                  href={resumeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={onClose}
                  className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[var(--color-primary)] px-6 py-3.5 text-xs font-bold uppercase tracking-widest text-white transition hover:bg-[var(--color-secondary)]"
                >
                  Download Resume
                  <ArrowUpRight className="h-4 w-4" />
                </a>
              )}
            </div>

            <div className="space-y-4 border-t border-white/10 pt-5">
              {profile?.availabilityStatus && (
                <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-widest text-white/75">
                  <span className="h-2 w-2 rounded-full bg-[var(--color-primary)]" />
                  <span>{profile.availabilityStatus}</span>
                </div>
              )}
              <SocialLinks profile={profile} settings={settings} variant="dark" />
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
