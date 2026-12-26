import { Link } from 'react-router-dom';
import { Lock } from 'lucide-react';
import type { Profile, WebsiteSettings } from '@/types/portfolio';
import { parseNavItems } from '@/lib/utils';
import { SocialLinks } from '@/components/ui/SocialLinks';

interface FooterProps {
  profile: Profile | null;
  settings: WebsiteSettings | null;
}

export function Footer({ profile, settings }: FooterProps) {
  const navItems = parseNavItems(settings?.navItems);
  const year = new Date().getFullYear();
  const brand = profile?.name || settings?.siteTitle?.split('—')[0]?.trim() || 'Portfolio';
  const footerText =
    settings?.footerText || `© ${year} ${brand}. All rights reserved.`;

  return (
    <footer className="bg-[#111111] text-white">
      <div className="h-1 w-full bg-[var(--color-primary)]" />
      <div className="mx-auto max-w-7xl px-5 py-14 sm:px-8 lg:px-10">
        <div className="flex flex-col justify-between gap-10 md:flex-row md:items-start">
          <div className="max-w-sm">
            <div className="flex items-center gap-2.5">
              <span className="h-3 w-3 rounded-full bg-[var(--color-primary)]" />
              <span className="font-display-condensed text-3xl uppercase tracking-wide">
                {brand}
              </span>
            </div>
            {(profile?.designation || settings?.siteDescription) && (
              <p className="mt-3 text-sm leading-relaxed text-white/65">
                {profile?.designation || settings?.siteDescription}
              </p>
            )}
            <div className="mt-5">
              <SocialLinks profile={profile} settings={settings} variant="dark" />
            </div>
          </div>

          <div className="flex flex-wrap gap-x-8 gap-y-3">
            {navItems.map((item) => (
              <a
                key={item.href + item.label}
                href={item.href}
                className="text-xs font-bold uppercase tracking-[0.16em] text-white/75 transition hover:text-[var(--color-primary)]"
              >
                {item.label}
              </a>
            ))}
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-6 text-xs text-white/50 sm:flex-row sm:items-center">
          <p>{footerText}</p>
          <Link
            to="/admin/login"
            className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-white/45 transition hover:text-[var(--color-primary)]"
          >
            <Lock className="h-3 w-3" />
            <span>Admin Portal</span>
          </Link>
        </div>
      </div>
    </footer>
  );
}
