import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight, ExternalLink, Github, Star } from 'lucide-react';
import type { Project } from '@/types/portfolio';
import { parseStringList, resolveMediaUrl } from '@/lib/utils';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { EmptyState } from '@/components/ui/StateDisplay';
import { ProjectDetailModal } from './ProjectDetailModal';

interface ProjectsSectionProps {
  projects: Project[];
}

export function ProjectsSection({ projects }: ProjectsSectionProps) {
  const [selected, setSelected] = useState<Project | null>(null);
  const [filter, setFilter] = useState<'ALL' | 'FEATURED'>('ALL');

  const publishedProjects = useMemo(
    () => projects.filter((p) => p.published !== false),
    [projects],
  );
  const featuredCount = useMemo(
    () => publishedProjects.filter((p) => p.featured).length,
    [publishedProjects],
  );
  const visible = useMemo(
    () =>
      filter === 'FEATURED'
        ? publishedProjects.filter((p) => p.featured)
        : publishedProjects,
    [publishedProjects, filter],
  );

  return (
    <section id="work" className="reveal-section bg-[#FFFFFF] py-20 md:py-28">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <SectionHeader
            eyebrow="Selected Work"
            title="Featured Projects"
            subtitle="Production systems, backend APIs, and full-stack applications built with clean architecture."
            className="mb-0 md:mb-12"
          />

          {featuredCount > 0 && (
            <div className="mb-10 flex shrink-0 items-center gap-2 md:mb-12">
              {(['ALL', 'FEATURED'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilter(tab)}
                  className={`rounded-full px-5 py-2 text-xs font-bold uppercase tracking-wider transition ${
                    filter === tab
                      ? 'bg-[#111111] text-white'
                      : 'border border-neutral-200 bg-[#F5F5F5] text-neutral-600 hover:text-[#111111]'
                  }`}
                >
                  {tab === 'ALL' ? `All (${publishedProjects.length})` : `Featured (${featuredCount})`}
                </button>
              ))}
            </div>
          )}
        </div>

        {visible.length === 0 ? (
          <EmptyState
            title="No projects published yet"
            description="Projects added and published in the Admin Dashboard will appear here."
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:gap-8">
            {visible.map((project, idx) => {
              const thumbUrl = resolveMediaUrl(project.thumbnailUrl);
              const tags = parseStringList(project.technologies);

              return (
                <motion.article
                  key={project.id}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.35, delay: Math.min(idx * 0.05, 0.2) }}
                  onClick={() => setSelected(project)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelected(project);
                    }
                  }}
                  className="group flex cursor-pointer flex-col overflow-hidden rounded-[2rem] border border-neutral-200 bg-[#F5F5F5] transition-all duration-300 hover:-translate-y-1.5 hover:border-[var(--color-primary)]/40 hover:bg-white hover:shadow-card focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
                >
                  {/* Visual Banner */}
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#111111]">
                    {thumbUrl ? (
                      <img
                        src={thumbUrl}
                        alt={project.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="relative flex h-full w-full flex-col justify-between bg-gradient-to-br from-[#161616] via-[#111111] to-[#2b140b] p-7">
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-xs text-white/40">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <span className="h-10 w-10 rounded-full border border-white/10 bg-[var(--color-primary)]/20" />
                        </div>
                        <div>
                          <div className="mb-3 h-1 w-12 rounded-full bg-[var(--color-primary)] transition-all duration-300 group-hover:w-20" />
                          <p className="font-display-condensed text-4xl uppercase leading-[0.9] text-white sm:text-5xl">
                            {project.title}
                          </p>
                        </div>
                      </div>
                    )}

                    {project.featured && (
                      <span className="absolute left-4 top-4 inline-flex items-center gap-1 rounded-full bg-[var(--color-primary)] px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-white shadow-md">
                        <Star className="h-3 w-3 fill-current" />
                        Featured
                      </span>
                    )}

                    <span className="absolute bottom-4 right-4 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#111111] shadow-md transition-all duration-300 group-hover:bg-[var(--color-primary)] group-hover:text-white">
                      <ArrowUpRight className="h-5 w-5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </span>
                  </div>

                  {/* Body */}
                  <div className="flex flex-1 flex-col justify-between p-6 sm:p-7">
                    <div>
                      <h3 className="text-2xl font-extrabold tracking-tight text-[#111111] transition-colors group-hover:text-[var(--color-primary)]">
                        {project.title}
                      </h3>
                      {(project.shortDescription || project.fullDescription) && (
                        <p className="mt-2.5 line-clamp-2 text-sm leading-relaxed text-neutral-600">
                          {project.shortDescription || project.fullDescription}
                        </p>
                      )}
                    </div>

                    <div className="mt-6 flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-neutral-200/70">
                      <div className="flex flex-wrap gap-1.5">
                        {tags.slice(0, 4).map((tag) => (
                          <span
                            key={tag}
                            className="rounded-full bg-white px-2.5 py-1 font-mono text-[11px] font-medium text-[#171717] border border-neutral-200/80"
                          >
                            {tag}
                          </span>
                        ))}
                        {tags.length > 4 && (
                          <span className="rounded-full bg-neutral-200/60 px-2.5 py-1 font-mono text-[11px] text-neutral-600">
                            +{tags.length - 4}
                          </span>
                        )}
                      </div>

                      <div
                        className="flex items-center gap-2"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {project.githubUrl && (
                          <a
                            href={project.githubUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`${project.title} GitHub repository`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-neutral-300 bg-white text-[#171717] transition hover:border-[#111111] hover:bg-[#111111] hover:text-white"
                          >
                            <Github className="h-3.5 w-3.5" />
                          </a>
                        )}
                        {project.liveUrl && (
                          <a
                            href={project.liveUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`${project.title} live demo`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-neutral-300 bg-white text-[#171717] transition hover:border-[var(--color-primary)] hover:bg-[var(--color-primary)] hover:text-white"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </div>
        )}
      </div>

      <ProjectDetailModal project={selected} onClose={() => setSelected(null)} />
    </section>
  );
}
