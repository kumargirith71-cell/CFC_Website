import { Briefcase, Calendar, MapPin } from 'lucide-react';
import type { Experience } from '@/types/portfolio';
import {
  formatDateRange,
  parseLineList,
  parseStringList,
  resolveMediaUrl,
} from '@/lib/utils';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { EmptyState } from '@/components/ui/StateDisplay';

interface ExperienceSectionProps {
  experience: Experience[];
}

export function ExperienceSection({ experience }: ExperienceSectionProps) {
  return (
    <section id="experience" className="reveal-section bg-[#F5F5F5] py-20 md:py-28">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
        <SectionHeader
          eyebrow="Career Path"
          title="Work Experience"
          subtitle="Backend engineering experience building reliable APIs, data layers, and cloud-ready services."
        />

        {experience.length === 0 ? (
          <EmptyState
            title="Experience entries coming soon"
            description="Roles added through the Admin Dashboard will appear on this timeline."
          />
        ) : (
          <div className="relative mx-auto max-w-4xl">
            {/* Vertical Timeline Rail */}
            <div
              aria-hidden="true"
              className="absolute bottom-2 left-5 top-2 w-px bg-neutral-300 md:left-8"
            />

            <div className="space-y-8">
              {experience.map((item) => {
                const dateLabel = formatDateRange(
                  item.startDate,
                  item.endDate,
                  item.current,
                );
                const responsibilities = parseLineList(item.responsibilities);
                const technologies = parseStringList(item.technologies);
                const logoUrl = resolveMediaUrl(item.logoUrl);

                return (
                  <article
                    key={item.id}
                    className="timeline-card relative pl-14 md:pl-20"
                  >
                    {/* Node */}
                    <div className="absolute left-2.5 top-6 flex h-5 w-5 items-center justify-center rounded-full border-4 border-[#F5F5F5] bg-[var(--color-primary)] shadow-sm md:left-[22px]" />

                    <div className="rounded-[2rem] border border-neutral-200 bg-white p-6 shadow-sm transition-all duration-200 hover:border-[var(--color-primary)]/40 hover:shadow-card sm:p-8">
                      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                        <div className="flex items-start gap-4">
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-neutral-200 bg-[#F5F5F5] text-[#111111]">
                            {logoUrl ? (
                              <img
                                src={logoUrl}
                                alt={item.company}
                                className="h-full w-full object-contain p-1.5"
                              />
                            ) : (
                              <Briefcase className="h-5 w-5 text-[var(--color-primary)]" />
                            )}
                          </div>
                          <div>
                            <h3 className="text-xl font-extrabold text-[#111111] sm:text-2xl">
                              {item.designation}
                            </h3>
                            <p className="mt-0.5 text-base font-semibold text-[var(--color-primary)]">
                              {item.company}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                          {item.employmentType && (
                            <span className="rounded-full bg-[#F5F5F5] px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-neutral-600">
                              {item.employmentType}
                            </span>
                          )}
                          {dateLabel && (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#111111] px-3.5 py-1 font-mono text-[11px] font-medium text-white">
                              <Calendar className="h-3 w-3 text-[var(--color-primary)]" />
                              {dateLabel}
                            </span>
                          )}
                        </div>
                      </div>

                      {item.location && (
                        <p className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-neutral-500">
                          <MapPin className="h-3.5 w-3.5" />
                          <span>{item.location}</span>
                        </p>
                      )}

                      {item.description && (
                        <p className="mt-4 text-sm leading-relaxed text-neutral-700 sm:text-base">
                          {item.description}
                        </p>
                      )}

                      {responsibilities.length > 0 && (
                        <ul className="mt-4 space-y-2">
                          {responsibilities.map((bullet, idx) => (
                            <li
                              key={`${idx}-${bullet.slice(0, 12)}`}
                              className="flex items-start gap-2.5 text-sm leading-relaxed text-neutral-700"
                            >
                              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--color-primary)]" />
                              <span>{bullet}</span>
                            </li>
                          ))}
                        </ul>
                      )}

                      {technologies.length > 0 && (
                        <div className="mt-6 flex flex-wrap gap-2 border-t border-neutral-100 pt-5">
                          {technologies.map((tech) => (
                            <span
                              key={tech}
                              className="rounded-full border border-neutral-200 bg-[#F5F5F5] px-3 py-1 font-mono text-[11px] font-medium text-[#171717]"
                            >
                              {tech}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
