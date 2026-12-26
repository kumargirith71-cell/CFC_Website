import { AlertCircle, RefreshCw } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
  className?: string;
}

export function ErrorState({
  title = 'Unable to load content',
  message = 'Please check that the backend service is running and try again.',
  onRetry,
  className,
}: ErrorStateProps) {
  return (
    <div
      className={cn(
        'mx-auto flex max-w-md flex-col items-center justify-center rounded-3xl border border-neutral-200 bg-white px-8 py-12 text-center shadow-card',
        className,
      )}
    >
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--color-primary)]/10 text-[var(--color-primary)]">
        <AlertCircle className="h-6 w-6" />
      </div>
      <h3 className="text-lg font-bold text-[#171717]">{title}</h3>
      <p className="mt-2 text-sm text-neutral-600">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#111111] px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-white transition hover:bg-[var(--color-primary)]"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Retry
        </button>
      )}
    </div>
  );
}

interface EmptyStateProps {
  title: string;
  description?: string;
  className?: string;
}

export function EmptyState({ title, description, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        'rounded-3xl border border-dashed border-neutral-300 bg-white/70 px-6 py-12 text-center',
        className,
      )}
    >
      <p className="text-base font-semibold text-[#171717]">{title}</p>
      {description && <p className="mt-1.5 text-sm text-neutral-500">{description}</p>}
    </div>
  );
}
