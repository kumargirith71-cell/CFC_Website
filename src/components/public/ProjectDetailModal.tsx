import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Github,
  Star,
  X,
} from 'lucide-react';
import type { Project } from '@/types/portfolio';
import { parseStringList, resolveMediaUrl } from '@/lib/utils';

interface ProjectDetailModalProps {
  project: Project | null;
  onClose: () => void;
}

export function ProjectDetailModal({ project, onClose }: ProjectDetailModalProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const slides = useMemo(() => {
    if (!project) return [];
    const list: { url: string; caption?: string | null }[] = [];
    const thumb = resolveMediaUrl(project.thumbnailUrl);
    if (thumb) list.push({ url: thumb, caption: project.title });
    (project.images || []).forEach((img) => {
      const resolved = resolveMediaUrl(img.imageUrl);
      if (resolved && !list.some((item) => item.url === resolved)) {
        list.push({ url: resolved, caption: img.caption });
      }
    });
    return list;
  }, [project]);

  useEffect(() => {
    setActiveIndex(0);
  }, [project?.id]);

  useEffect(() => {
    if (!project) return;
    const prevOverflow = document.body.style.overflow;
    const prevFocused = document.activeElement as HTMLElement | null;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
        return;
      }
      if (e.key === 'ArrowRight' && slides.length > 1) {
        setActiveIndex((i) => (i + 1) % slides.length);
        return;
      }
      if (e.key === 'ArrowLeft' && slides.length > 1) {
        setActiveIndex((i) => (i - 1 + slides.length) % slides.length);
        return;
      }
      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey, true);
      prevFocused?.focus?.();
    };
  }, [project, slides.length, onClose]);

  const tags = project ? parseStringList(project.technologies) : [];
  const activeSlide = slides[activeIndex];

  return (
    <AnimatePresence>
      {project && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={project.title}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#111111]/75 backdrop-blur-sm"
          />
          <motion.div
            ref={dialogRef}
            initial={{ opacity: 0, scale: 0.96, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-[2rem] bg-white shadow-2xl scrollbar-subtle"
          >
            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              aria-label="Close project details"
              className="absolute right-4 top-4 z-20 inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#111111]/80 text-white backdrop-blur-sm transition hover:bg-[var(--color-primary)]"
            >
              <X className="h-4 w-4" />
            </button>

            {/* Media Carousel */}
            {activeSlide ? (
              <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#111111]">
                <img
                  src={activeSlide.url}
                  alt={activeSlide.caption || project.title}
                  className="h-full w-full object-cover"
                />
                {slides.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveIndex((i) => (i - 1 + slides.length) % slides.length)
                      }
                      aria-label="Previous image"
                      className="absolute left-4 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2.5 text-[#111111] shadow-md transition hover:bg-[var(--color-primary)] hover:text-white"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveIndex((i) => (i + 1) % slides.length)}
                      aria-label="Next image"
                      className="absolute right-4 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2.5 text-[#111111] shadow-md transition hover:bg-[var(--color-primary)] hover:text-white"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                    <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 gap-1.5 rounded-full bg-[#111111]/60 px-3 py-1.5 backdrop-blur-sm">
                      {slides.map((_, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setActiveIndex(idx)}
                          aria-label={`View image ${idx + 1}`}
                          className={`h-2 rounded-full transition-all ${
                            idx === activeIndex
                              ? 'w-6 bg-[var(--color-primary)]'
                              : 'w-2 bg-white/50 hover:bg-white'
                          }`}
                        />
                      ))}
                    </div>
                  </>
                )}
              </div>
            ) : (
              <div className="hero-orange-canvas relative flex h-56 items-end p-8">
                <span className="font-display-condensed text-5xl uppercase text-white/90 sm:text-6xl">
                  {project.title}
                </span>
              </div>
            )}

            {/* Content */}
            <div className="p-6 sm:p-8 md:p-10">
              <div className="flex flex-wrap items-center gap-2.5">
                {project.featured && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--color-primary)]/10 px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--color-primary)]">
                    <Star className="h-3 w-3 fill-current" />
                    Featured
                  </span>
                )}
                <Link
                  to={`/projects/${project.id}`}
                  onClick={onClose}
                  className="inline-flex items-center gap-1 rounded-full bg-[#F5F5F5] px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-neutral-600 transition hover:bg-[#111111] hover:text-white"
                >
                  Open full page
                  <ArrowUpRight className="h-3 w-3" />
                </Link>
              </div>

              <h3 className="mt-4 font-display-condensed text-4xl uppercase text-[#111111] sm:text-5xl">
                {project.title}
              </h3>

              {(project.fullDescription || project.shortDescription) && (
                <p className="mt-4 whitespace-pre-line text-base leading-relaxed text-neutral-700">
                  {project.fullDescription || project.shortDescription}
                </p>
              )}

              {tags.length > 0 && (
                <div className="mt-6">
                  <p className="mb-2.5 font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-neutral-400">
                    Technologies
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full border border-neutral-200 bg-[#F5F5F5] px-3.5 py-1.5 font-mono text-xs font-medium text-[#171717]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {(project.githubUrl || project.liveUrl) && (
                <div className="mt-8 flex flex-wrap gap-3 border-t border-neutral-100 pt-6">
                  {project.liveUrl && (
                    <a
                      href={project.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-full bg-[var(--color-primary)] px-6 py-3 text-xs font-bold uppercase tracking-widest text-white transition hover:bg-[var(--color-secondary)]"
                    >
                      <ExternalLink className="h-4 w-4" />
                      Live Demo
                    </a>
                  )}
                  {project.githubUrl && (
                    <a
                      href={project.githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-full bg-[#111111] px-6 py-3 text-xs font-bold uppercase tracking-widest text-white transition hover:bg-neutral-800"
                    >
                      <Github className="h-4 w-4" />
                      Source Code
                    </a>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
