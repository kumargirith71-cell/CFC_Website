import { cn } from '@/lib/utils';

interface SkeletonProps {
  className?: string;
}

export function Skeleton({ className }: SkeletonProps) {
  return (
    <div
      className={cn(
        'animate-pulse rounded-xl bg-neutral-200/80',
        className,
      )}
    />
  );
}

export function PortfolioLoadingSkeleton() {
  return (
    <div className="min-h-screen bg-[#F5F5F5]">
      <div className="hero-orange-canvas relative min-h-screen overflow-hidden p-4 md:p-6">
        <div className="mx-auto grid min-h-[calc(100vh-3rem)] max-w-[1440px] grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="flex flex-col justify-between p-4 lg:col-span-6 lg:p-10">
            <Skeleton className="h-6 w-36 bg-white/25" />
            <div className="space-y-4">
              <Skeleton className="h-24 w-4/5 bg-white/25" />
              <Skeleton className="h-24 w-3/5 bg-white/25" />
              <Skeleton className="h-5 w-2/3 bg-white/20" />
              <div className="flex gap-3 pt-4">
                <Skeleton className="h-12 w-48 rounded-full bg-white/40" />
                <Skeleton className="h-12 w-44 rounded-full bg-white/20" />
              </div>
            </div>
            <div className="flex gap-3">
              <Skeleton className="h-9 w-9 rounded-full bg-white/20" />
              <Skeleton className="h-9 w-9 rounded-full bg-white/20" />
              <Skeleton className="h-9 w-9 rounded-full bg-white/20" />
            </div>
          </div>
          <div className="hidden rounded-[2rem] bg-white p-10 shadow-panel lg:col-span-6 lg:flex lg:flex-col lg:justify-between">
            <div className="flex justify-end gap-6">
              <Skeleton className="h-4 w-14" />
              <Skeleton className="h-4 w-14" />
              <Skeleton className="h-4 w-14" />
              <Skeleton className="h-4 w-14" />
              <Skeleton className="h-10 w-10 rounded-full" />
            </div>
            <div className="ml-auto w-60 space-y-3">
              <Skeleton className="h-3 w-28" />
              <Skeleton className="h-8 w-44" />
              <Skeleton className="h-4 w-full" />
            </div>
            <Skeleton className="ml-auto h-28 w-72 rounded-2xl" />
          </div>
        </div>
      </div>
    </div>
  );
}
