import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { PortfolioAggregate } from '@/types/portfolio';
import { publicApi } from '@/lib/api';
import { subscribePortfolioCache } from '@/lib/cache';
import {
  applyThemeColors,
  parseJsonRecord,
  parseSectionOrder,
} from '@/lib/utils';
import { PortfolioLoadingSkeleton } from '@/components/ui/Skeleton';
import { ErrorState } from '@/components/ui/StateDisplay';
import { StickyNavbar } from '@/components/public/Navbar';
import { HeroSection } from '@/components/public/HeroSection';
import { AboutSection } from '@/components/public/AboutSection';
import { SkillsSection } from '@/components/public/SkillsSection';
import { ProjectsSection } from '@/components/public/ProjectsSection';
import { ExperienceSection } from '@/components/public/ExperienceSection';
import { EducationCertificationsSection } from '@/components/public/EducationCertificationsSection';
import { GallerySection } from '@/components/public/GallerySection';
import { ContactSection } from '@/components/public/ContactSection';
import { Footer } from '@/components/public/Footer';

gsap.registerPlugin(ScrollTrigger);

export default function PublicPortfolioPage() {
  const [data, setData] = useState<PortfolioAggregate | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  const loadPortfolio = useCallback(async (forceRefresh = false) => {
    setError(null);
    if (!data) setLoading(true);
    try {
      const aggregate = await publicApi.getPortfolio(forceRefresh);
      setData(aggregate);
      if (aggregate.settings?.siteTitle) {
        document.title = aggregate.settings.siteTitle;
      }
      applyThemeColors(
        aggregate.settings?.primaryColor,
        aggregate.settings?.secondaryColor,
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not reach the portfolio API.',
      );
    } finally {
      setLoading(false);
    }
  }, [data]);

  useEffect(() => {
    loadPortfolio(false);
    // Re-fetch automatically when admin updates content in the same tab/session.
    return subscribePortfolioCache(() => {
      loadPortfolio(true);
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Section entrances & timeline reveals with GSAP ScrollTrigger.
  useEffect(() => {
    if (!data || !rootRef.current) return;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('.reveal-section').forEach((section) => {
        gsap.from(section, {
          y: 28,
          opacity: 0,
          duration: 0.75,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: section,
            start: 'top 86%',
            once: true,
          },
        });
      });

      gsap.utils.toArray<HTMLElement>('.timeline-card').forEach((card) => {
        gsap.from(card, {
          x: -20,
          opacity: 0,
          duration: 0.65,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: card,
            start: 'top 88%',
            once: true,
          },
        });
      });
    }, rootRef.current);

    return () => ctx.revert();
  }, [data]);

  const sectionOrder = useMemo(
    () => parseSectionOrder(data?.settings?.sectionOrder),
    [data?.settings?.sectionOrder],
  );

  const sectionVisibility = useMemo(
    () =>
      parseJsonRecord<Record<string, boolean>>(
        data?.settings?.sectionVisibility,
        {},
      ),
    [data?.settings?.sectionVisibility],
  );

  const isVisible = useCallback(
    (key: string) => {
      const normalized = key.toLowerCase();
      if (normalized in sectionVisibility) {
        return sectionVisibility[normalized] !== false;
      }
      return true;
    },
    [sectionVisibility],
  );

  if (loading && !data) {
    return <PortfolioLoadingSkeleton />;
  }

  if (error && !data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F5F5] p-6">
        <ErrorState
          title="Portfolio temporarily unavailable"
          message={error}
          onRetry={() => loadPortfolio(true)}
        />
      </div>
    );
  }

  if (!data) return null;

  const projects = data.projects || [];
  const skills = data.skills || [];
  const experience = data.experience || [];
  const education = data.education || [];
  const certifications = data.certifications || [];
  const gallery = data.gallery || [];

  const renderedGroups = new Set<string>();
  const renderSection = (key: string) => {
    const normalized = key.toLowerCase();
    switch (normalized) {
      case 'about':
        if (renderedGroups.has('about') || !isVisible('about')) return null;
        renderedGroups.add('about');
        return (
          <AboutSection
            key="about"
            profile={data.profile}
            education={education}
            experience={experience}
          />
        );
      case 'skills':
        if (renderedGroups.has('skills') || !isVisible('skills')) return null;
        renderedGroups.add('skills');
        return <SkillsSection key="skills" skills={skills} />;
      case 'projects':
      case 'work':
        if (renderedGroups.has('projects') || !isVisible(normalized)) return null;
        renderedGroups.add('projects');
        return <ProjectsSection key="projects" projects={projects} />;
      case 'experience':
        if (renderedGroups.has('experience') || !isVisible('experience')) return null;
        renderedGroups.add('experience');
        return <ExperienceSection key="experience" experience={experience} />;
      case 'education':
      case 'certifications': {
        if (renderedGroups.has('education')) return null;
        const showEdu = isVisible('education');
        const showCerts = isVisible('certifications');
        if (!showEdu && !showCerts) return null;
        const eduItems = showEdu ? education : [];
        const certItems = showCerts ? certifications : [];
        if ((!showEdu || !showCerts) && eduItems.length === 0 && certItems.length === 0) {
          return null;
        }
        renderedGroups.add('education');
        return (
          <EducationCertificationsSection
            key="education"
            education={eduItems}
            certifications={certItems}
          />
        );
      }
      case 'gallery':
        if (renderedGroups.has('gallery') || !isVisible('gallery')) return null;
        renderedGroups.add('gallery');
        return <GallerySection key="gallery" gallery={gallery} />;
      case 'contact':
        if (renderedGroups.has('contact') || !isVisible('contact')) return null;
        renderedGroups.add('contact');
        return (
          <ContactSection
            key="contact"
            profile={data.profile}
            settings={data.settings}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div ref={rootRef} className="min-h-screen bg-[#F5F5F5] text-[#171717]">
      <StickyNavbar
        profile={data.profile}
        settings={data.settings}
        resumeUrl={data.resume?.fileUrl || null}
      />

      <main>
        <HeroSection
          profile={data.profile}
          hero={data.hero}
          character={data.character}
          resume={data.resume}
          settings={data.settings}
          experience={experience}
          education={education}
          projectCount={projects.filter((p) => p.published !== false).length}
          skillCount={skills.filter((s) => s.enabled !== false).length}
        />

        {sectionOrder.map((key) => renderSection(key))}
      </main>

      <Footer profile={data.profile} settings={data.settings} />
    </div>
  );
}
