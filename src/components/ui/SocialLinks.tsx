import { Github, Globe, Instagram, Linkedin, Mail, Twitter } from 'lucide-react';
import type { Profile, WebsiteSettings } from '@/types/portfolio';
import { cn } from '@/lib/utils';

interface SocialLinksProps {
  profile?: Profile | null;
  settings?: WebsiteSettings | null;
  variant?: 'hero' | 'dark' | 'light';
  className?: string;
}

export function SocialLinks({
  profile,
  settings,
  variant = 'hero',
  className,
}: SocialLinksProps) {
  const links = [
    {
      label: 'GitHub',
      href: profile?.githubUrl || settings?.githubUrl,
      icon: Github,
    },
    {
      label: 'LinkedIn',
      href: profile?.linkedinUrl || settings?.linkedinUrl,
      icon: Linkedin,
    },
    {
      label: 'Twitter / X',
      href: profile?.twitterUrl || settings?.twitterUrl,
      icon: Twitter,
    },
    {
      label: 'Instagram',
      href: profile?.instagramUrl || settings?.instagramUrl,
      icon: Instagram,
    },
    {
      label: 'Website',
      href: profile?.websiteUrl || settings?.websiteUrl,
      icon: Globe,
    },
    {
      label: 'Email',
      href:
        profile?.email || settings?.contactEmail
          ? `mailto:${profile?.email || settings?.contactEmail}`
          : null,
      icon: Mail,
    },
  ].filter((item): item is { label: string; href: string; icon: typeof Github } =>
    Boolean(item.href && item.href.trim()),
  );

  if (links.length === 0) return null;

  const itemClasses =
    variant === 'hero'
      ? 'border-white/30 bg-white/10 text-white hover:border-white hover:bg-white hover:text-[#111111]'
      : variant === 'dark'
        ? 'border-white/15 bg-white/5 text-white/80 hover:border-[var(--color-primary)] hover:bg-[var(--color-primary)] hover:text-white'
        : 'border-neutral-200 bg-white text-[#171717] hover:border-[var(--color-primary)] hover:bg-[var(--color-primary)] hover:text-white';

  return (
    <div className={cn('flex flex-wrap items-center gap-2.5', className)}>
      {links.map(({ label, href, icon: Icon }) => (
        <a
          key={label}
          href={href}
          target={href.startsWith('mailto:') ? undefined : '_blank'}
          rel={href.startsWith('mailto:') ? undefined : 'noopener noreferrer'}
          aria-label={label}
          title={label}
          className={cn(
            'inline-flex h-10 w-10 items-center justify-center rounded-full border backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5',
            itemClasses,
          )}
        >
          <Icon className="h-4 w-4" />
        </a>
      ))}
    </div>
  );
}
