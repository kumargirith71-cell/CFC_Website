import { cn } from '@/lib/utils';

interface SectionHeaderProps {
  eyebrow: string;
  title: string;
  subtitle?: string;
  align?: 'left' | 'center';
  className?: string;
}

export function SectionHeader({
  eyebrow,
  title,
  subtitle,
  align = 'left',
  className,
}: SectionHeaderProps) {
  return (
    <div
      className={cn(
        'mb-12 md:mb-16',
        align === 'center' && 'mx-auto max-w-2xl text-center',
        className,
      )}
    >
      <div
        className={cn(
          'mb-3 inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[0.22em] text-[var(--color-primary)]',
          align === 'center' && 'justify-center',
        )}
      >
        <span className="h-2 w-2 rounded-full bg-[var(--color-primary)]" />
        <span>{eyebrow}</span>
      </div>
      <h2 className="font-display-condensed text-5xl uppercase text-[#111111] sm:text-6xl md:text-7xl">
        {title}
      </h2>
      {subtitle && (
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-neutral-600 md:text-lg">
          {subtitle}
        </p>
      )}
    </div>
  );
}
