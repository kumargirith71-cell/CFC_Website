import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Cloud,
  Code2,
  Cpu,
  Database,
  Layout,
  Server,
  Shield,
  Terminal,
  Wrench,
} from 'lucide-react';
import type { Skill } from '@/types/portfolio';
import { cn, resolveMediaUrl } from '@/lib/utils';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { EmptyState } from '@/components/ui/StateDisplay';

interface SkillsSectionProps {
  skills: Skill[];
}

function getCategoryIcon(category: string) {
  switch (category.toUpperCase()) {
    case 'BACKEND':
      return Server;
    case 'DATABASE':
      return Database;
    case 'FRONTEND':
      return Layout;
    case 'DEVOPS':
      return Cloud;
    case 'TOOLS':
      return Wrench;
    case 'SECURITY':
      return Shield;
    default:
      return Code2;
  }
}

function getCategoryLabel(category: string): string {
  if (category === 'ALL') return 'All Skills';
  return category.charAt(0).toUpperCase() + category.slice(1).toLowerCase();
}

export function SkillsSection({ skills }: SkillsSectionProps) {
  const visibleSkills = useMemo(
    () => skills.filter((s) => s.enabled !== false),
    [skills],
  );

  const categories = useMemo(() => {
    const preferredOrder = ['BACKEND', 'DATABASE', 'FRONTEND', 'DEVOPS', 'TOOLS'];
    const found = Array.from(
      new Set(visibleSkills.map((s) => (s.category || 'OTHER').toUpperCase())),
    );
    const ordered = [
      ...preferredOrder.filter((c) => found.includes(c)),
      ...found.filter((c) => !preferredOrder.includes(c)),
    ];
    return ['ALL', ...ordered];
  }, [visibleSkills]);

  const [activeCategory, setActiveCategory] = useState<string>('ALL');

  const filtered = useMemo(() => {
    if (activeCategory === 'ALL') return visibleSkills;
    return visibleSkills.filter(
      (s) => (s.category || 'OTHER').toUpperCase() === activeCategory,
    );
  }, [visibleSkills, activeCategory]);

  return (
    <section id="skills" className="reveal-section bg-[#F5F5F5] py-20 md:py-28">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
        <SectionHeader
          eyebrow="Tech Stack"
          title="Skills & Expertise"
          subtitle="Core technologies, frameworks, databases, and cloud infrastructure managed dynamically from the backend."
        />

        {visibleSkills.length === 0 ? (
          <EmptyState
            title="No skills published yet"
            description="Skills added in the Admin Dashboard will appear here automatically."
          />
        ) : (
          <>
            {/* Interactive Category Filter Tabs */}
            <div
              role="tablist"
              aria-label="Filter skills by category"
              className="mb-10 flex flex-wrap gap-2"
            >
              {categories.map((category) => {
                const isActive = activeCategory === category;
                const count =
                  category === 'ALL'
                    ? visibleSkills.length
                    : visibleSkills.filter(
                        (s) => (s.category || 'OTHER').toUpperCase() === category,
                      ).length;

                return (
                  <button
                    key={category}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveCategory(category)}
                    className={cn(
                      'relative inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold uppercase tracking-[0.12em] transition-colors',
                      isActive
                        ? 'text-white'
                        : 'border border-neutral-200 bg-white text-[#171717]/80 hover:border-[var(--color-primary)]/40 hover:text-[#111111]',
                    )}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="activeSkillCategoryPill"
                        transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                        className="absolute inset-0 rounded-full bg-[#111111]"
                      />
                    )}
                    <span className="relative z-10">{getCategoryLabel(category)}</span>
                    <span
                      className={cn(
                        'relative z-10 rounded-full px-1.5 py-0.5 font-mono text-[10px]',
                        isActive ? 'bg-[var(--color-primary)] text-white' : 'bg-neutral-100 text-neutral-500',
                      )}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Skill Cards Grid */}
            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:gap-4 lg:grid-cols-4 xl:grid-cols-5">
              {filtered.map((skill, idx) => {
                const Icon = getCategoryIcon(skill.category || '');
                const iconUrl = resolveMediaUrl(skill.iconUrl);
                const proficiency =
                  typeof skill.proficiency === 'number' && skill.proficiency > 0
                    ? Math.min(100, Math.max(0, skill.proficiency))
                    : null;

                return (
                  <motion.div
                    key={skill.id}
                    layout
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25, delay: Math.min(idx * 0.02, 0.2) }}
                    className="group flex flex-col justify-between rounded-2xl border border-neutral-200/80 bg-white p-4 transition-all duration-200 hover:-translate-y-1 hover:border-[var(--color-primary)]/50 hover:shadow-card sm:p-5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F5F5F5] text-[#111111] transition-colors group-hover:bg-[var(--color-primary)] group-hover:text-white">
                        {iconUrl ? (
                          <img
                            src={iconUrl}
                            alt={skill.name}
                            className="h-6 w-6 object-contain"
                          />
                        ) : skill.iconKey === 'terminal' ? (
                          <Terminal className="h-5 w-5" />
                        ) : skill.iconKey === 'cpu' ? (
                          <Cpu className="h-5 w-5" />
                        ) : (
                          <Icon className="h-5 w-5" />
                        )}
                      </div>
                      <span className="font-mono text-[10px] font-medium uppercase tracking-wider text-neutral-400">
                        {(skill.category || '').slice(0, 4)}
                      </span>
                    </div>

                    <div className="mt-4">
                      <p className="text-sm font-bold text-[#111111] sm:text-[15px]">
                        {skill.name}
                      </p>
                      {proficiency !== null && (
                        <div className="mt-2.5">
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-100">
                            <div
                              className="h-full rounded-full bg-[var(--color-primary)] transition-all duration-500"
                              style={{ width: `${proficiency}%` }}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
