import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Maximize2, X } from 'lucide-react';
import type { GalleryImage } from '@/types/portfolio';
import { resolveMediaUrl } from '@/lib/utils';
import { SectionHeader } from '@/components/ui/SectionHeader';

interface GallerySectionProps {
  gallery: GalleryImage[];
}

export function GallerySection({ gallery }: GallerySectionProps) {
  const [active, setActive] = useState<GalleryImage | null>(null);

  if (gallery.length === 0) return null;

  return (
    <section id="gallery" className="reveal-section bg-[#F5F5F5] py-20 md:py-28">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
        <SectionHeader
          eyebrow="Showcase"
          title="Gallery"
          subtitle="Snapshots, events, architecture diagrams, and visual highlights."
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {gallery.map((item) => {
            const url = resolveMediaUrl(item.imageUrl);
            if (!url) return null;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActive(item)}
                className="group relative aspect-[4/3] overflow-hidden rounded-[1.5rem] border border-neutral-200 bg-[#111111] text-left focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
              >
                <img
                  src={url}
                  alt={item.title || 'Gallery image'}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 flex flex-col justify-between bg-gradient-to-t from-[#111111]/85 via-transparent to-transparent p-5 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                  <span className="ml-auto inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-[#111111]">
                    <Maximize2 className="h-4 w-4" />
                  </span>
                  <div>
                    {item.category && (
                      <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[var(--color-primary)]">
                        {item.category}
                      </p>
                    )}
                    {item.title && (
                      <p className="mt-1 text-base font-bold text-white">{item.title}</p>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <AnimatePresence>
        {active && resolveMediaUrl(active.imageUrl) && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label={active.title || 'Gallery preview'}
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setActive(null)}
              className="absolute inset-0 bg-[#111111]/85 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative z-10 max-h-[90vh] max-w-4xl overflow-hidden rounded-[2rem] bg-[#111111] p-3 text-white shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setActive(null)}
                aria-label="Close lightbox"
                className="absolute right-5 top-5 z-20 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-[#111111] transition hover:bg-[var(--color-primary)] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
              <img
                src={resolveMediaUrl(active.imageUrl)!}
                alt={active.title || 'Gallery image'}
                className="max-h-[75vh] w-full rounded-[1.5rem] object-contain"
              />
              {(active.title || active.description) && (
                <div className="px-4 pb-3 pt-4">
                  {active.title && <h4 className="text-lg font-bold">{active.title}</h4>}
                  {active.description && (
                    <p className="mt-1 text-sm text-white/75">{active.description}</p>
                  )}
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
}
